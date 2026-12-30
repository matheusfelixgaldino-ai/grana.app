import { ICONES, ID_OUTROS, TONS } from '@/lib/categorias/catalogo';
import { dataPorExtenso, ehDataReal, formatarDataCurta, hojeLocal } from '@/lib/datas';
import { formatarBRL } from '@/lib/dinheiro';
import type { Lancamento } from '@/lib/folego/tipos';
import { migrar, VAZIO, VERSAO, type DadosPersistidos } from './formato';

/** Tudo o que é da pessoa. O exemplo e o tema ficam fora. */
export type DadosCopia = Pick<DadosPersistidos, 'ajuste' | 'contas' | 'metas' | 'lancamentos' | 'categorias'>;
export interface Copia {
  /** Instante ISO em que o arquivo foi baixado. */
  criadaEm: string;
  dados: DadosCopia;
}
export type LeituraDaCopia = ({ ok: true } & Copia) | { ok: false; motivo: string; /** O lançamento cuja data causou a recusa. */ dataErradaEm?: Lancamento };

const APP = 'grana.app';
/** Bem acima do que cabe no localStorage (cerca de 5 MB): o arquivo de qualquer pessoa passa. */
export const LIMITE_COPIA_BYTES = 10 * 1024 * 1024;

export const nomeDaCopia = () => `grana-copia-${hojeLocal()}.json`;

/** A cópia usa a versão do formato gravado no navegador: assim, cópias antigas passam pela mesma migração. */
export function montarCopia({ ajuste, contas, metas, lancamentos, categorias }: DadosCopia, agora: Date): string {
  return JSON.stringify({ app: APP, versao: VERSAO, criadaEm: agora.toISOString(), dados: { ajuste, contas, metas, lancamentos, categorias } });
}

const NAO_E_COPIA = 'Este arquivo não é uma cópia do grana.app.';
export const GRANDE_DEMAIS = 'Este arquivo é grande demais para ser uma cópia do grana.app (máx. 10 MB).';
const INCOMPLETO = 'Não deu para ler este arquivo. Ele está incompleto ou não é uma cópia do grana.app.';
const E_CSV = 'Este arquivo é um CSV, não uma cópia. Para trazer os lançamentos dele, use "Importar CSV", em Ajustes.';
const MAIS_NOVA = 'Esta cópia foi feita numa versão mais nova do app. Recarregue a página para atualizar e tente de novo.';
const DANIFICADA = 'Esta cópia está danificada: falta informação ou algo nela não é do grana.app.';
const VALOR = 'Esta cópia tem um valor que não está em centavos inteiros.';
const REPETIDO = 'Esta cópia tem um item repetido.';
const SEM_OUTROS = 'Nesta cópia falta a categoria "Outros", que o app sempre tem.';
const dataErrada = (v: unknown) => {
  const dia = typeof v === 'string' && dataPorExtenso(v);
  return `Esta cópia tem uma data que não existe${dia ? ` (${dia})` : ''}.`;
};

class Recusada extends Error {
  constructor(motivo: string, readonly dataErradaEm?: Lancamento) {
    super(motivo);
  }
}
const exigir = (certo: boolean, motivo = DANIFICADA, dataErradaEm?: Lancamento) => {
  if (!certo) throw new Recusada(motivo, dataErradaEm);
};

type Objeto = Record<string, unknown>;
const objeto = (v: unknown): Objeto => {
  exigir(typeof v === 'object' && v !== null && !Array.isArray(v));
  return v as Objeto;
};
const texto = (v: unknown) => exigir(typeof v === 'string');
const centavos = (v: unknown, minimo = 1) => exigir(Number.isSafeInteger(v) && (v as number) >= minimo, VALOR);
const mes = (v: unknown) => exigir(typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v), dataErrada(v));
const instante = (v: unknown) =>
  exigir(typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v) && ehDataReal(v.slice(0, 10)) && !Number.isNaN(Date.parse(v)), dataErrada(v));
const opcional = (v: unknown, conferir: (v: unknown) => void) => {
  if (v !== undefined) conferir(v);
};

function lista(v: unknown, conferir: (item: Objeto) => void) {
  exigir(Array.isArray(v));
  const ids = new Set<unknown>();
  for (const bruto of v as unknown[]) {
    const item = objeto(bruto);
    exigir(typeof item.id === 'string' && item.id !== '');
    exigir(!ids.has(item.id), REPETIDO);
    ids.add(item.id);
    conferir(item);
  }
  return ids;
}

/** Vínculo com conta, meta ou categoria que não está na cópia é válido: o app mantém o lançamento quando a pessoa a exclui. */
function conferir(d: Objeto) {
  if (d.ajuste !== null) {
    const ajuste = objeto(d.ajuste);
    centavos(ajuste.valor, Number.MIN_SAFE_INTEGER);
    instante(ajuste.definidoEm);
  }
  lista(d.contas, (c) => {
    texto(c.descricao);
    centavos(c.valor);
    exigir(Number.isInteger(c.diaVencimento) && (c.diaVencimento as number) >= 1 && (c.diaVencimento as number) <= 31);
    opcional(c.desde, mes);
  });
  lista(d.metas, (m) => {
    texto(m.nome);
    centavos(m.valorMensal);
    opcional(m.alvo, centavos);
    opcional(m.pulados, (p) => {
      exigir(Array.isArray(p));
      (p as unknown[]).forEach(mes);
    });
  });
  lista(d.lancamentos, (l) => {
    exigir(l.tipo === 'gasto' || l.tipo === 'entrada');
    centavos(l.valor);
    texto(l.descricao);
    exigir(typeof l.data === 'string' && ehDataReal(l.data), dataErrada(l.data), typeof l.data === 'string' ? (l as unknown as Lancamento) : undefined);
    instante(l.criadoEm);
    opcional(l.dataMudouEm, instante);
    opcional(l.mesConta, mes);
    opcional(l.foraDoSaldo, (v) => exigir(v === true));
    for (const vinculo of [l.contaFixaId, l.metaId, l.categoriaId]) opcional(vinculo, texto);
  });
  const categorias = lista(d.categorias, (c) => {
    texto(c.nome);
    exigir(typeof c.icone === 'string' && Object.hasOwn(ICONES, c.icone));
    exigir(typeof c.cor === 'string' && Object.hasOwn(TONS, c.cor));
    opcional(c.orcamento, centavos);
  });
  exigir(categorias.has(ID_OUTROS), SEM_OUTROS);
}

/** Lê e confere o arquivo inteiro. Qualquer problema recusa tudo, com o motivo em uma frase. */
export function lerCopia(conteudo: string): LeituraDaCopia {
  const limpo = conteudo.replace(/^\uFEFF/, '');
  let lido: unknown;
  try {
    lido = JSON.parse(limpo);
  } catch {
    return { ok: false, motivo: /^data[;,]tipo[;,]/i.test(limpo) ? E_CSV : INCOMPLETO };
  }
  try {
    const arquivo = lido as Objeto | null;
    exigir(arquivo?.app === APP, NAO_E_COPIA);
    const { versao, criadaEm, dados } = arquivo!;
    exigir(Number.isInteger(versao) && (versao as number) >= 1);
    exigir((versao as number) <= VERSAO, MAIS_NOVA);
    instante(criadaEm);
    const migrados = versao === VERSAO ? objeto(dados) : { ...VAZIO, ...migrar(objeto(dados), versao as number) };
    conferir(migrados as Objeto);
    const { ajuste, contas, metas, lancamentos, categorias } = migrados as DadosCopia;
    return { ok: true, criadaEm: criadaEm as string, dados: { ajuste, contas, metas, lancamentos, categorias } };
  } catch (erro) {
    // A migração de uma cópia antiga adulterada pode quebrar no meio: também é recusa.
    if (!(erro instanceof Recusada)) return { ok: false, motivo: DANIFICADA };
    return { ok: false, motivo: erro.message, ...(erro.dataErradaEm && { dataErradaEm: erro.dataErradaEm }) };
  }
}

/** Lê o arquivo que a pessoa escolheu. */
export async function lerArquivoDeCopia(arquivo: File): Promise<LeituraDaCopia> {
  if (arquivo.size > LIMITE_COPIA_BYTES) return { ok: false, motivo: GRANDE_DEMAIS };
  try {
    return lerCopia(new TextDecoder('utf-8', { fatal: true }).decode(await arquivo.arrayBuffer()));
  } catch {
    return { ok: false, motivo: INCOMPLETO };
  }
}

const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** O que há nos dados, um item por linha, para comparar a cópia com o aparelho. */
export function resumoDosDados({ ajuste, contas, metas, lancamentos, categorias }: DadosCopia): string[] {
  const orcamentos = categorias.filter((c) => c.orcamento).length;
  const linhas = [
    lancamentos.length > 0 && contar(lancamentos.length, 'lançamento', 'lançamentos'),
    contas.length > 0 && contar(contas.length, 'conta fixa', 'contas fixas'),
    metas.length > 0 && contar(metas.length, 'meta', 'metas'),
    orcamentos > 0 && contar(orcamentos, 'orçamento', 'orçamentos'),
    ajuste && `Saldo informado: ${formatarBRL(ajuste.valor)}`,
  ].filter((l): l is string => Boolean(l));
  return linhas.length > 0 ? linhas : ['Nada guardado ainda'];
}

/** "20/11/2026", no fuso do aparelho. */
export function diaDaCopia(criadaEm: string): string {
  const data = hojeLocal(new Date(criadaEm));
  return `${formatarDataCurta(data)}/${data.slice(0, 4)}`;
}

import Papa from 'papaparse';
import type { Lancamento } from '@/lib/folego/tipos';
import { parseValorBRL } from '@/lib/dinheiro';
import { CATEGORIAS_INICIAIS, ID_OUTROS, LIMITE_NOME, type Categoria } from '@/lib/categorias/catalogo';
import { categoriaDe, ehGastoVariavel, normalizarNome } from '@/lib/categorias/regras';

/**
 * Linha válida do CSV: o que vira lançamento ao importar (sem vínculo com conta fixa nem com meta).
 * `categoria` é o nome (de uma categoria existente ou de uma das `categoriasNovas`); o store resolve o id.
 */
export type NovoLancamento = Omit<Lancamento, 'id' | 'criadoEm' | 'contaFixaId' | 'categoriaId' | 'metaId' | 'mesConta' | 'foraDoSaldo'> & { categoria?: string };

export interface ResultadoImportacao {
  validas: NovoLancamento[];
  erros: { linha: number; mensagem: string }[];
  duplicadas: number;
  /** Nomes que não existem no aparelho e serão criados (no máximo LIMITE_CATEGORIAS_NOVAS). */
  categoriasNovas: string[];
  /** Nomes novos além do limite: os gastos deles entram em "Outros". */
  categoriasForaDoLimite: number;
}

/** Um arquivo malformado não pode criar dezenas de categorias. */
export const LIMITE_CATEGORIAS_NOVAS = 20;

const COLUNAS = ['data', 'tipo', 'descricao', 'valor'] as const;
const COLUNA_CATEGORIA = 'categoria';
const BOM = '﻿';
const ERRO_CABECALHO = 'Cabeçalho esperado: data;tipo;descricao;valor (a coluna categoria é opcional)';

/** Centavos → "1234,56" (sem separador de milhar). */
function valorCSV(centavos: number): string {
  return `${Math.floor(centavos / 100)},${String(centavos % 100).padStart(2, '0')}`;
}

/** Formato v2: BOM UTF-8, `;`, AAAA-MM-DD, valor 1234,56, categoria pelo nome (vazia em entradas e contas fixas), CRLF. */
export function exportarCSV(lancamentos: Lancamento[], categorias: Categoria[] = CATEGORIAS_INICIAIS): string {
  const linhas = lancamentos.map((l) => [
    l.data,
    l.tipo,
    l.descricao,
    valorCSV(l.valor),
    ehGastoVariavel(l) ? categoriaDe(l, categorias).nome : '',
  ]);
  const corpo = linhas.length
    ? Papa.unparse(linhas, { delimiter: ';', newline: '\r\n', quotes: false }) + '\r\n'
    : '';
  return `${BOM}${[...COLUNAS, COLUNA_CATEGORIA].join(';')}\r\n${corpo}`;
}

/** Bytes do arquivo → texto. Tenta UTF-8; se não for válido, lê como Windows-1252 (Excel em português). */
export function decodificarCSV(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

const normalizar = (s: string) =>
  s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const chave = (l: NovoLancamento) => `${l.data}|${l.tipo}|${l.valor}|${l.descricao.trim().toLowerCase()}`;

/** AAAA-MM-DD ou DD/MM/AAAA → AAAA-MM-DD, só se a data existir no calendário. */
function lerData(texto: string): string | null {
  const t = texto.trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t) ?? /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t);
  if (!m) return null;
  const [a, me, d] = t.includes('/') ? [m[3], m[2], m[1]] : [m[1], m[2], m[3]];
  const dt = new Date(Date.UTC(Number(a), Number(me) - 1, Number(d)));
  const volta = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
  const iso = `${a}-${me}-${d}`;
  return volta === iso ? iso : null;
}

/**
 * Lê um CSV v1. `linha` nos erros é a linha do arquivo (o cabeçalho é a linha 1).
 * Duplicada, por contagem: se o arquivo tem N linhas com a chave data|tipo|valor|descrição e o aparelho
 * já tem M, entram max(0, N − M). Duas compras iguais no mesmo dia (ida e volta de ônibus) são reais.
 */
export function importarCSV(
  texto: string,
  existentes: Lancamento[],
  categorias: Categoria[] = CATEGORIAS_INICIAIS,
): ResultadoImportacao {
  const limpo = texto.replace(/^﻿/, '');
  const primeira = limpo.split(/\r?\n/, 1)[0] ?? '';
  const delimiter = primeira.includes(';') ? ';' : ',';
  const { data } = Papa.parse<string[]>(limpo, { delimiter, skipEmptyLines: 'greedy' });

  const cabecalho = (data[0] ?? []).map(normalizar);
  const v2 = cabecalho.length === COLUNAS.length + 1 && cabecalho[COLUNAS.length] === COLUNA_CATEGORIA;
  if ((cabecalho.length !== COLUNAS.length && !v2) || COLUNAS.some((c, i) => cabecalho[i] !== c)) {
    return { validas: [], erros: [{ linha: 1, mensagem: ERRO_CABECALHO }], duplicadas: 0, categoriasNovas: [], categoriasForaDoLimite: 0 };
  }

  // Nome normalizado → nome final. Existentes primeiro; nomes novos entram até o limite.
  const conhecidas = new Map(categorias.map((c) => [normalizarNome(c.nome), c]));
  const novas = new Map<string, string>();
  const foraDoLimite = new Set<string>();
  const resolverCategoria = (texto: string | undefined): string | undefined => {
    const nome = (texto ?? '').trim().slice(0, LIMITE_NOME).trim();
    const k = normalizarNome(nome);
    if (!k) return undefined;
    const existente = conhecidas.get(k);
    if (existente) return existente.id === ID_OUTROS ? undefined : existente.nome;
    // "Outros" é a categoria fixa mesmo que a pessoa a tenha renomeado neste aparelho.
    if (k === ID_OUTROS) return undefined;
    if (novas.has(k)) return novas.get(k);
    if (novas.size >= LIMITE_CATEGORIAS_NOVAS) {
      foraDoLimite.add(k);
      return undefined;
    }
    novas.set(k, nome);
    return nome;
  };

  // Papa pula linhas em branco; para reportar a linha do arquivo, mapeamos cada registro à sua linha.
  const linhasDoArquivo = limpo.split(/\r?\n/);
  const numeros: number[] = [];
  linhasDoArquivo.forEach((l, i) => {
    if (l.trim() !== '') numeros.push(i + 1);
  });

  // Quantas de cada chave o aparelho já tem; cada linha igual do arquivo consome uma.
  const jaExistem = new Map<string, number>();
  for (const l of existentes) jaExistem.set(chave(l), (jaExistem.get(chave(l)) ?? 0) + 1);
  const resultado: ResultadoImportacao = { validas: [], erros: [], duplicadas: 0, categoriasNovas: [], categoriasForaDoLimite: 0 };

  data.slice(1).forEach((campos, i) => {
    const linha = numeros[i + 1] ?? i + 2;
    const erro = (mensagem: string) => resultado.erros.push({ linha, mensagem });
    if (campos.length < COLUNAS.length) return erro(`Linha incompleta: esperado ${COLUNAS.length} colunas`);

    const [dataTxt, tipoTxt, descricao, valorTxt, categoriaTxt] = campos;
    const data = lerData(dataTxt);
    if (!data) return erro(`Data inválida: ${dataTxt.trim()}`);
    const tipo = normalizar(tipoTxt);
    if (tipo !== 'gasto' && tipo !== 'entrada') return erro('Tipo deve ser "gasto" ou "entrada"');
    const valor = parseValorBRL(valorTxt);
    if (valor === null) return erro(`Valor inválido: ${valorTxt.trim()}`);

    const novo: NovoLancamento = { data, tipo, valor, descricao: descricao.trim() };
    const k = chave(novo);
    const restantes = jaExistem.get(k) ?? 0;
    if (restantes > 0) {
      jaExistem.set(k, restantes - 1);
      resultado.duplicadas++;
      return;
    }
    const categoria = tipo === 'gasto' && v2 ? resolverCategoria(categoriaTxt) : undefined;
    resultado.validas.push(categoria ? { ...novo, categoria } : novo);
  });

  resultado.categoriasNovas = [...novas.values()];
  resultado.categoriasForaDoLimite = foraDoLimite.size;
  return resultado;
}

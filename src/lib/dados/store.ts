'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { dataAceita, hojeLocal, mesDe, ultimoDiaDoMes, type DataISO } from '@/lib/datas';
import { gerarDemo } from './demo';
import type { DadosCopia } from './copia';
import { dadosDaPessoa } from './exemplo';
import { migrar, VAZIO, VERSAO, type DadosPersistidos } from './formato';
import { aplicarSemGravar, armazenamento, avisarTroca, CHAVE_DADOS, conhecer, estadoGravacao, mudarGravacao, textoDeOutraAba, textoGravado } from './gravacao';
import type { ContaFixa, Lancamento, Meta } from '@/lib/folego/tipos';
import { descricaoGuardar } from '@/lib/metas/calculo';
import { ID_OUTROS, type Categoria } from '@/lib/categorias/catalogo';
import { nomeLivre, normalizarNome } from '@/lib/categorias/regras';
import type { NovoLancamento as LinhaCSV } from '@/lib/csv';

export type NovoLancamentoStore = Omit<Lancamento, 'id' | 'criadoEm'>;

/** O que se pode mudar num lançamento; o que não vier fica como está. */
export type EdicaoLancamento = Partial<Pick<Lancamento, 'tipo' | 'valor' | 'data' | 'descricao' | 'categoriaId'>>;

interface EstadoGrana extends DadosPersistidos {
  /** No exemplo, informar o saldo é começar com os próprios dados: sai do exemplo levando o que é da pessoa. */
  definirSaldo(valor: number): void;
  /** Data que não existe ou com ano fora de 2000 a 2100: nada muda. */
  adicionarLancamento(l: NovoLancamentoStore): void;
  adicionarLancamentos(ls: NovoLancamentoStore[]): void;
  /**
   * Importa histórico (CSV): os lançamentos alimentam o ritmo, mas nunca mexem no saldo, em nenhuma data.
   */
  importarLancamentos(ls: LinhaCSV[], categoriasNovas?: string[]): void;
  /**
   * Corrige um lançamento sem mudar o id, o criadoEm nem o foraDoSaldo: se ele mexe no saldo é a regra de saldo.ts que
   * decide, com a data nova. Pagamento de conta e guardado para meta só mudam de valor e data, e a data do guardado fica
   * no mesmo mês; a do pagamento vai até o fim do mês atual. Valor ≤ 0, data fora do limite ou
   * fora de 2000 a 2100: nada muda. Uma data inválida que já estava salva não prende o guardado ao mês dela.
   */
  editarLancamento(id: string, dados: EdicaoLancamento): void;
  removerLancamento(id: string): void;
  /** Desfaz uma remoção: devolve o lançamento como era (mesmo id e criadoEm). */
  restaurarLancamento(l: Lancamento): void;
  /** A conta vale a partir do mês atual. `pagaEm`: a conta já foi paga este mês, antes do saldo informado (não sai do saldo de novo). */
  adicionarConta(c: Omit<ContaFixa, 'id' | 'desde'>, opcoes?: { pagaEm?: DataISO }): void;
  /** Vale para os meses ainda não pagos, atrasos inclusive; o `desde` e os pagamentos feitos não mudam. Valor ≤ 0 é ignorado. */
  editarConta(id: string, dados: Omit<ContaFixa, 'id' | 'desde'>): void;
  removerConta(id: string): void;
  restaurarConta(c: ContaFixa): void;
  /**
   * Quita um mês da conta (`mes`; o padrão é o de `hoje`), com a data de hoje, e devolve o id do pagamento (para o
   * Desfazer). `jaSaiuDoSaldo`: o dinheiro já não estava no saldo, então não é descontado de novo.
   */
  marcarContaPaga(contaId: string, hoje: DataISO, opcoes?: { mes?: string; jaSaiuDoSaldo?: boolean }): string | undefined;
  /** `guardadaEm`: já guardou este mês, antes do saldo informado (não sai do saldo de novo). Valor ≤ 0 não cria. */
  adicionarMeta(m: Omit<Meta, 'id' | 'pulados'>, opcoes?: { guardadaEm?: DataISO }): void;
  /** Vale na hora e não mexe no que já foi guardado. `alvo: undefined` tira o alvo. */
  editarMeta(id: string, dados: Partial<Omit<Meta, 'id' | 'pulados'>>): void;
  /** Remove só a meta: o que já foi guardado continua no histórico. */
  removerMeta(id: string): void;
  restaurarMeta(m: Meta, posicao: number): void;
  /** Registra o guardado do mês: um gasto com `metaId`, fora do ritmo e das categorias. Devolve o id (para o Desfazer). */
  marcarMetaGuardada(metaId: string, hoje: DataISO): string | undefined;
  /** Tira a contribuição do cálculo deste mês; no mês seguinte ela volta. */
  pularMeta(metaId: string, hoje: DataISO): void;
  desfazerPulo(metaId: string, hoje: DataISO): void;
  /** Mudou de ideia depois de pular: desfaz o pulo do mês e registra o guardado, num passo só. */
  guardarMetaPulada(metaId: string, hoje: DataISO): void;
  /** Cria a categoria e devolve o id. */
  adicionarCategoria(c: Omit<Categoria, 'id'>): string;
  /** Troca o que vier em `dados`; o que não vier (o orçamento, por exemplo) fica como está. Orçamento ≤ 0 em `dados` tira o orçamento. */
  editarCategoria(id: string, dados: Partial<Omit<Categoria, 'id'>>): void;
  /** Orçamento por mês em centavos, ou null para tirar. Zero ou negativo é ignorado (diferente de editarCategoria, que tira). */
  definirOrcamento(categoriaId: string, valor: number | null): void;
  /** Remove só a categoria: os gastos dela passam a contar como "Outros". "Outros" não sai. */
  removerCategoria(id: string): void;
  /** Desfaz uma remoção: devolve a categoria na posição em que estava (com nome livre, se o dela foi reusado). */
  restaurarCategoria(c: Categoria, posicao: number): void;
  carregarDemo(): void;
  /** Sai do exemplo: `levar` fica só com o que é da pessoa (sem nada do exemplo); senão, apaga tudo. */
  sairDoExemplo(levar: boolean): void;
  /** Apaga tudo do aparelho e volta à primeira tela. */
  apagarTudo(): void;
  /** Troca tudo pelo que está na cópia e sai do exemplo. O que volta serve para desfazer. */
  restaurarCopia(dados: DadosCopia): Restauracao;
  /** Volta ao que era, só se nada mudou desde a restauração (aqui ou em outra aba). Devolve se voltou. */
  desfazerRestauracao(r: Restauracao): boolean;
}

export interface Restauracao {
  antes: DadosPersistidos;
  depois: DadosPersistidos;
}

const agora = () => new Date().toISOString();
/** Sem chaves com undefined: "sem orçamento" é a ausência da propriedade, também no que é gravado. Orçamento ≤ 0 também vira ausência. */
const semVazios = (c: Categoria): Categoria =>
  Object.fromEntries(
    Object.entries(c).filter(([k, v]) => v !== undefined && !(k === 'orcamento' && !((v as number) > 0))),
  ) as unknown as Categoria;
const metaSemVazios = (m: Meta): Meta =>
  Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined && !(Array.isArray(v) && v.length === 0))) as unknown as Meta;
const positivoOuAusente = (v: number | undefined) => v === undefined || v > 0;
const novo = (l: NovoLancamentoStore, criadoEm = agora()): Lancamento => ({ ...l, id: crypto.randomUUID(), criadoEm });

function editado(l: Lancamento, dados: EdicaoLancamento): Lancamento {
  const { valor = l.valor, data = l.data } = dados;
  if (!(valor > 0) || !dataAceita(data)) return l;
  const dataAnteriorVale = dataAceita(l.data);
  if (l.metaId && dataAnteriorVale && mesDe(data) !== mesDe(l.data)) return l;
  // Num mês seguinte, a conta ficaria quitada sem o dinheiro sair deste mês.
  if (l.contaFixaId && data > ultimoDiaDoMes(hojeLocal())) return l;
  const novoLancamento: Lancamento = { ...l, valor, data, ...(data !== l.data && { dataMudouEm: agora() }) };
  if (l.contaFixaId) return { ...novoLancamento, mesConta: l.mesConta ?? mesDe(dataAnteriorVale ? l.data : data) };
  if (l.metaId) return novoLancamento;
  const { tipo = l.tipo, descricao = l.descricao } = dados;
  // Entrada não tem categoria; quem deixa de ser entrada começa em "Outros".
  const categoriaId = dados.categoriaId ?? l.categoriaId ?? (l.tipo === 'entrada' ? ID_OUTROS : undefined);
  delete novoLancamento.categoriaId;
  return { ...novoLancamento, tipo, descricao, ...(tipo === 'gasto' && categoriaId && { categoriaId }) };
}

/** Falha ao ler o armazenamento do navegador (JSON corrompido). Bloqueio total aparece como `persist` ausente. */
let falhaLeitura = false;
const ouvintesFalha = new Set<() => void>();
export const leituraFalhou = () => falhaLeitura;
export function ouvirFalhaLeitura(avisar: () => void) {
  ouvintesFalha.add(avisar);
  return () => ouvintesFalha.delete(avisar);
}

const soDados = ({ ajuste, contas, metas, lancamentos, demo, categorias, origemExemplo }: DadosPersistidos): DadosPersistidos => ({ ajuste, contas, metas, lancamentos, demo, categorias, origemExemplo });

/** Nada mudou entre os dois: toda mudança, daqui ou de outra aba, troca a referência do que mudou. */
export const mesmosDados = (a: DadosPersistidos, b: DadosPersistidos) =>
  (Object.keys(VAZIO) as (keyof DadosPersistidos)[]).every((chave) => a[chave] === b[chave]);

/** Toda ação lê antes o que outra aba gravou: assim ela soma com os dados de lá, em vez de gravar por cima. */
function comLeituraAntes<T extends object>(estado: T): T {
  return Object.fromEntries(
    Object.entries(estado).map(([chave, valor]) => [
      chave,
      typeof valor !== 'function'
        ? valor
        : (...args: unknown[]) => {
            sincronizar();
            return valor(...args);
          },
    ]),
  ) as T;
}

/** Dados do usuário, só no aparelho (PRODUCT.md › Product Principles 5). */
export const useGrana = create<EstadoGrana>()(
  persist<EstadoGrana, [], [], DadosPersistidos>(
    (set, get) => comLeituraAntes<EstadoGrana>({
      ...VAZIO,
      definirSaldo: (valor) =>
        set((s) => {
          const ajuste = { valor, definidoEm: agora() };
          return s.demo ? { ...dadosDaPessoa(s), ajuste, demo: false, origemExemplo: null } : { ajuste };
        }),
      adicionarLancamento: (l) => set((s) => (dataAceita(l.data) ? { lancamentos: [...s.lancamentos, novo(l)] } : s)),
      adicionarLancamentos: (ls) => set((s) => ({ lancamentos: [...s.lancamentos, ...ls.map((l) => novo(l))] })),
      importarLancamentos: (ls, categoriasNovas = []) =>
        set((s) => {
          const criadoEm = agora();
          // Categorias que o CSV trouxe e o aparelho não tinha: ícone de etiqueta e tom ardósia, como "Outros".
          const criadas: Categoria[] = categoriasNovas
            .filter((nome) => !s.categorias.some((c) => normalizarNome(c.nome) === normalizarNome(nome)))
            .map((nome) => ({ id: crypto.randomUUID(), nome, icone: 'etiqueta', cor: 'ardosia' }));
          const categorias = [...s.categorias, ...criadas];
          const porNome = new Map(categorias.map((c) => [normalizarNome(c.nome), c.id]));
          const lancamentos = ls.map(({ categoria, ...l }) => {
            const categoriaId = categoria ? porNome.get(normalizarNome(categoria)) : undefined;
            return novo({ ...l, ...(categoriaId && { categoriaId }), foraDoSaldo: true }, criadoEm);
          });
          return { categorias, lancamentos: [...s.lancamentos, ...lancamentos] };
        }),
      editarLancamento: (id, dados) => set((s) => ({ lancamentos: s.lancamentos.map((l) => (l.id === id ? editado(l, dados) : l)) })),
      removerLancamento: (id) => set((s) => ({ lancamentos: s.lancamentos.filter((l) => l.id !== id) })),
      restaurarLancamento: (l) =>
        set((s) => (s.lancamentos.some((x) => x.id === l.id) ? s : { lancamentos: [...s.lancamentos, l] })),
      adicionarConta: (c, opcoes) =>
        set((s) => {
          const conta: ContaFixa = { ...c, id: crypto.randomUUID(), desde: mesDe(hojeLocal()) };
          const pagamento = opcoes?.pagaEm
            ? [novo({ tipo: 'gasto', valor: c.valor, data: opcoes.pagaEm, descricao: c.descricao, contaFixaId: conta.id, mesConta: mesDe(opcoes.pagaEm), foraDoSaldo: true })]
            : [];
          return { contas: [...s.contas, conta], lancamentos: [...s.lancamentos, ...pagamento] };
        }),
      editarConta: (id, dados) =>
        set((s) => (dados.valor > 0 ? { contas: s.contas.map((c) => (c.id === id ? { ...c, ...dados } : c)) } : s)),
      removerConta: (id) => set((s) => ({ contas: s.contas.filter((c) => c.id !== id) })),
      restaurarConta: (c) => set((s) => (s.contas.some((x) => x.id === c.id) ? s : { contas: [...s.contas, c] })),
      marcarContaPaga: (contaId, hoje, { mes = mesDe(hoje), jaSaiuDoSaldo = false } = {}) => {
        const conta = get().contas.find((c) => c.id === contaId);
        if (!conta) return undefined;
        const pagamento = novo({
          tipo: 'gasto', valor: conta.valor, data: hoje, descricao: conta.descricao, contaFixaId: conta.id, mesConta: mes,
          ...(jaSaiuDoSaldo && { foraDoSaldo: true as const }),
        });
        set((s) => ({ lancamentos: [...s.lancamentos, pagamento] }));
        return pagamento.id;
      },
      adicionarMeta: (m, opcoes) =>
        set((s) => {
          if (!(m.valorMensal > 0) || !positivoOuAusente(m.alvo)) return s;
          const meta = metaSemVazios({ ...m, id: crypto.randomUUID() });
          const guardado = opcoes?.guardadaEm
            ? [novo({ tipo: 'gasto', valor: meta.valorMensal, data: opcoes.guardadaEm, descricao: descricaoGuardar(meta.nome), metaId: meta.id, foraDoSaldo: true })]
            : [];
          return { metas: [...s.metas, meta], lancamentos: [...s.lancamentos, ...guardado] };
        }),
      editarMeta: (id, dados) =>
        set((s) => {
          if (('valorMensal' in dados && !(dados.valorMensal! > 0)) || !positivoOuAusente(dados.alvo)) return s;
          return { metas: s.metas.map((m) => (m.id === id ? metaSemVazios({ ...m, ...dados, id }) : m)) };
        }),
      removerMeta: (id) => set((s) => ({ metas: s.metas.filter((m) => m.id !== id) })),
      restaurarMeta: (m, posicao) =>
        set((s) => {
          if (s.metas.some((x) => x.id === m.id)) return s;
          const metas = [...s.metas];
          metas.splice(Math.min(Math.max(posicao, 0), metas.length), 0, m);
          return { metas };
        }),
      marcarMetaGuardada: (metaId, hoje) => {
        const meta = get().metas.find((m) => m.id === metaId);
        if (!meta) return undefined;
        const guardado = novo({ tipo: 'gasto', valor: meta.valorMensal, data: hoje, descricao: descricaoGuardar(meta.nome), metaId });
        set((s) => ({ lancamentos: [...s.lancamentos, guardado] }));
        return guardado.id;
      },
      pularMeta: (metaId, hoje) =>
        set((s) => ({
          metas: s.metas.map((m) =>
            m.id !== metaId || m.pulados?.includes(mesDe(hoje)) ? m : { ...m, pulados: [...(m.pulados ?? []), mesDe(hoje)] },
          ),
        })),
      desfazerPulo: (metaId, hoje) =>
        set((s) => ({
          metas: s.metas.map((m) => (m.id !== metaId ? m : metaSemVazios({ ...m, pulados: m.pulados?.filter((p) => p !== mesDe(hoje)) }))),
        })),
      guardarMetaPulada: (metaId, hoje) => {
        get().desfazerPulo(metaId, hoje);
        get().marcarMetaGuardada(metaId, hoje);
      },
      adicionarCategoria: (c) => {
        const id = crypto.randomUUID();
        set((s) => ({ categorias: [...s.categorias, semVazios({ ...c, id })] }));
        return id;
      },
      editarCategoria: (id, dados) =>
        set((s) => ({ categorias: s.categorias.map((c) => (c.id === id ? semVazios({ ...c, ...dados, id }) : c)) })),
      definirOrcamento: (categoriaId, valor) => {
        if (valor !== null && !(valor > 0)) return;
        get().editarCategoria(categoriaId, { orcamento: valor ?? undefined });
      },
      removerCategoria: (id) =>
        set((s) => (id === ID_OUTROS ? s : { categorias: s.categorias.filter((c) => c.id !== id) })),
      restaurarCategoria: (c, posicao) =>
        set((s) => {
          if (s.categorias.some((x) => x.id === c.id)) return s;
          const categorias = [...s.categorias];
          categorias.splice(Math.min(Math.max(posicao, 0), categorias.length), 0, { ...c, nome: nomeLivre(c.nome, s.categorias) });
          return { categorias };
        }),
      carregarDemo: () => {
        const demo = gerarDemo(hojeLocal(), new Date());
        set({ ...demo, metas: [], demo: true, origemExemplo: { ajuste: demo.ajuste, categorias: demo.categorias } });
      },
      sairDoExemplo: (levar) =>
        levar ? set((s) => ({ ...dadosDaPessoa(s), demo: false, origemExemplo: null })) : get().apagarTudo(),
      apagarTudo: () => set(VAZIO),
      restaurarCopia: (dados) => {
        const antes = soDados(get());
        const depois: DadosPersistidos = { ...VAZIO, ...dados };
        set(depois);
        avisarTroca();
        return { antes, depois };
      },
      desfazerRestauracao: ({ antes, depois }) => {
        if (!mesmosDados(get(), depois)) return false;
        set(antes);
        avisarTroca();
        return true;
      },
    }),
    {
      name: CHAVE_DADOS,
      storage: createJSONStorage(armazenamento),
      version: VERSAO,
      partialize: soDados,
      migrate: migrar,
      onRehydrateStorage: () => (_estado, erro) => {
        falhaLeitura = Boolean(erro);
        ouvintesFalha.forEach((avisar) => avisar());
      },
    },
  ),
);

/** O estado que outra aba gravou, já na versão atual; null se não dá para ler. */
function lerTexto(texto: string): DadosPersistidos | null {
  try {
    const { state, version } = JSON.parse(texto);
    if (typeof state !== 'object' || state === null) return null;
    return { ...VAZIO, ...(version === VERSAO ? state : migrar(state, version)) };
  } catch {
    return null;
  }
}

/** Troca o que está na memória pelo que outra aba gravou, sem regravar. Ilegível: fica o que está aqui. */
function adotar(texto: string): boolean {
  const dados = lerTexto(texto);
  conhecer(texto);
  if (dados) aplicarSemGravar(() => useGrana.setState(dados));
  return dados !== null;
}

/**
 * Lê o que outra aba gravou desde a última leitura. Com mudanças daqui ainda sem salvar, nada é trocado: vira
 * conflito, e a pessoa escolhe no aviso.
 */
export function sincronizar() {
  if (!useGrana.persist?.hasHydrated()) return;
  const texto = textoDeOutraAba();
  if (texto === null) {
    // A outra aba voltou atrás: não há mais o que escolher, só o que salvar.
    if (estadoGravacao() === 'conflito') mudarGravacao('falhou');
    return;
  }
  if (estadoGravacao() === 'ok') adotar(texto);
  else mudarGravacao('conflito');
}

/** Grava de novo o que está na memória; se der certo, o aviso de falha sai (gravacao.ts). */
export const tentarGravar = () => useGrana.setState({});

/** Conflito: grava o que está nesta aba por cima do que a outra salvou. */
export function ficarComEstaAba() {
  const texto = textoDeOutraAba();
  if (texto !== null) conhecer(texto);
  mudarGravacao('falhou');
  tentarGravar();
}

/** Conflito: descarta o que só existe nesta aba e lê o que a outra salvou. */
export function ficarComOutraAba() {
  const texto = textoGravado();
  // Sem nada legível lá, o aviso continua: nunca grava o contrário do que a pessoa escolheu.
  if (texto !== null && lerTexto(texto) && adotar(texto)) mudarGravacao('ok');
}

/** Dados ilegíveis: põe a cópia no lugar deles e abre o app. Se não der para gravar, nada muda, e devolve false. */
export function restaurarSobreIlegiveis(dados: DadosCopia): boolean {
  // Outra aba pode ter consertado os dados: aí o app abre com eles, e a cópia não passa por cima.
  void useGrana.persist.rehydrate();
  if (!leituraFalhou()) return true;
  const { antes } = useGrana.getState().restaurarCopia(dados);
  if (estadoGravacao() !== 'ok') {
    aplicarSemGravar(() => useGrana.setState(antes));
    mudarGravacao('ok');
    return false;
  }
  void useGrana.persist.rehydrate();
  return true;
}

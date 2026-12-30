import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lerCopia, montarCopia, nomeDaCopia, type DadosCopia } from '@/lib/dados/copia';
import { gerarDemo } from '@/lib/dados/demo';
import { useGrana } from '@/lib/dados/store';
import { CATEGORIAS_INICIAIS } from '@/lib/categorias/catalogo';
import { congelarHoje } from '../../helpers/dados';

beforeEach(() => congelarHoje());
afterEach(() => vi.useRealTimers());

/** Um de cada campo que o app grava, inclusive vínculos com itens que já foram excluídos. */
const DADOS: DadosCopia = {
  ajuste: { valor: -12345, definidoEm: '2026-12-01T10:00:00.000Z' },
  contas: [
    { id: 'c1', descricao: 'Aluguel', valor: 90000, diaVencimento: 31, desde: '2026-10' },
    { id: 'c2', descricao: '', valor: 1, diaVencimento: 1 },
  ],
  metas: [
    { id: 'm1', nome: 'Viagem', valorMensal: 10000, alvo: 300000, pulados: ['2026-11', '2026-12'] },
    { id: 'm2', nome: 'Reserva', valorMensal: 5000 },
  ],
  lancamentos: [
    { id: 'l1', tipo: 'gasto', valor: 1890, data: '2024-02-29', descricao: 'Pão "doce"; 🥐', criadoEm: '2026-12-01T10:00:00-03:00', dataMudouEm: '2026-12-02T10:00:00.000Z', categoriaId: 'excluida' },
    { id: 'l2', tipo: 'gasto', valor: 90000, data: '2026-12-05', descricao: 'Aluguel', criadoEm: '2026-12-05T10:00:00.000Z', contaFixaId: 'excluida', mesConta: '2026-11', foraDoSaldo: true },
    { id: 'l3', tipo: 'gasto', valor: 100, data: '2026-12-05', descricao: 'Guardar', criadoEm: '2026-12-05T10:00:00.000Z', metaId: 'excluida' },
    { id: 'l4', tipo: 'entrada', valor: 9007199254740991, data: '2027-01-01', descricao: 'Freela', criadoEm: '2026-12-05T10:00:00.000Z' },
  ],
  categorias: CATEGORIAS_INICIAIS.map((c) => (c.id === 'comida' ? { ...c, orcamento: 40000 } : c)),
};
const AGORA = new Date('2026-12-08T12:00:00-03:00');
const objeto = () => JSON.parse(montarCopia(DADOS, AGORA));
/** A cópia de DADOS com uma mudança em cima do JSON. */
function com(mudar: (c: ReturnType<typeof objeto>) => void) {
  const c = objeto();
  mudar(c);
  return lerCopia(JSON.stringify(c));
}
const motivo = (r: ReturnType<typeof lerCopia>) => (r.ok ? 'ACEITOU' : r.motivo);

describe('montarCopia', () => {
  it('identificador, versão, data e só os dados da pessoa', () => {
    const c = objeto();
    expect(Object.keys(c)).toEqual(['app', 'versao', 'criadaEm', 'dados']);
    expect(c).toMatchObject({ app: 'grana.app', versao: 3, criadaEm: '2026-12-08T15:00:00.000Z' });
    expect(Object.keys(c.dados).sort()).toEqual(['ajuste', 'categorias', 'contas', 'lancamentos', 'metas']);
  });
  it('nome do arquivo com a data de hoje', () => expect(nomeDaCopia()).toBe('grana-copia-2026-12-08.json'));
});

describe('lerCopia aceita', () => {
  it('ida e volta: tudo idêntico, inclusive vínculos com itens excluídos', () => {
    expect(lerCopia(montarCopia(DADOS, AGORA))).toEqual({ ok: true, criadaEm: AGORA.toISOString(), dados: DADOS });
  });
  it('o que o app gera sozinho, do exemplo a cada ação', () => {
    const s = useGrana.getState;
    s().apagarTudo();
    s().definirSaldo(0);
    s().adicionarConta({ descricao: 'Luz', valor: 100, diaVencimento: 5 }, { pagaEm: '2026-12-08' });
    s().adicionarMeta({ nome: 'Viagem', valorMensal: 100, alvo: 1000 }, { guardadaEm: '2026-12-08' });
    s().pularMeta(s().metas[0].id, '2026-12-08');
    s().adicionarCategoria({ nome: 'Pet', icone: 'pata', cor: 'azul', orcamento: 5 });
    s().importarLancamentos([{ tipo: 'gasto', valor: 5, data: '2025-01-01', descricao: '', categoria: 'Pet' }]);
    s().adicionarLancamento({ tipo: 'gasto', valor: 5, data: '2026-12-08', descricao: 'Pão', categoriaId: 'comida' });
    s().editarLancamento(s().lancamentos.at(-1)!.id, { data: '2026-12-07' });
    const r = lerCopia(montarCopia(s(), AGORA));
    expect(r.ok && r.dados.lancamentos).toEqual(s().lancamentos);
    expect(r.ok && r.dados.contas).toEqual(s().contas);
    expect(motivo(lerCopia(montarCopia({ ...gerarDemo('2026-12-08', AGORA), metas: [] }, AGORA)))).toBe('ACEITOU');
    s().apagarTudo();
    expect(motivo(lerCopia(montarCopia(s(), AGORA)))).toBe('ACEITOU');
  });
  it('versões antigas passam pela migração do app', () => {
    const v1 = com((c) => {
      c.versao = 1;
      c.dados = { ajuste: { valor: 1, definidoEm: '2026-12-01T10:00:00.000Z' }, contas: [{ id: 'c', descricao: 'Luz', valor: 1, diaVencimento: 1 }], lancamentos: [{ ...DADOS.lancamentos[2], criadoEm: '2026-12-01T09:59:59.999Z' }] };
    });
    expect(v1).toMatchObject({ ok: true, dados: { metas: [], categorias: CATEGORIAS_INICIAIS, contas: [{ desde: '2026-12' }], lancamentos: [{ foraDoSaldo: true }] } });
  });
  it('BOM no começo do arquivo', () => expect(motivo(lerCopia('\uFEFF' + montarCopia(DADOS, AGORA)))).toBe('ACEITOU'));
});

describe('lerCopia recusa o arquivo inteiro e diz o motivo', () => {
  it('JSON quebrado', () => expect(motivo(lerCopia(montarCopia(DADOS, AGORA).slice(0, -20)))).toMatch(/incompleto/));
  it('CSV', () => expect(motivo(lerCopia('\uFEFFdata;tipo;descricao;valor;categoria\r\n'))).toMatch(/é um CSV/));
  it.each(['null', '[]', '1', '"x"', '{}', '{"app":"outro","versao":3}'])('de outro app: %s', (t) => expect(motivo(lerCopia(t))).toMatch(/não é uma cópia do grana\.app/));
  it('versão mais nova', () => expect(motivo(com((c) => (c.versao = 4)))).toMatch(/versão mais nova/));

  type Copia = ReturnType<typeof objeto>;
  it.each<[string, RegExp, (c: Copia) => void]>([
    ['versão que não é número', /danificada/, (c) => (c.versao = '3')],
    ['versão zero', /danificada/, (c) => (c.versao = 0)],
    ['data da cópia inválida', /data que não existe/, (c) => (c.criadaEm = 'ontem')],
    ['data da cópia em 31/02', /data que não existe/, (c) => (c.criadaEm = '2026-02-31T10:00:00.000Z')],
    ['sem dados', /danificada/, (c) => (c.dados = null)],
    ['lista que não é lista', /danificada/, (c) => (c.dados.lancamentos = {})],
    ['lista faltando', /danificada/, (c) => delete c.dados.contas],
    ['item nulo', /danificada/, (c) => (c.dados.contas[0] = null)],
    ['valor com fração', /centavos inteiros/, (c) => (c.dados.lancamentos[0].valor = 10.5)],
    ['valor em texto', /centavos inteiros/, (c) => (c.dados.lancamentos[0].valor = '1890')],
    ['valor zero', /centavos inteiros/, (c) => (c.dados.lancamentos[0].valor = 0)],
    ['valor negativo numa conta', /centavos inteiros/, (c) => (c.dados.contas[0].valor = -1)],
    ['valor grande demais', /centavos inteiros/, (c) => (c.dados.metas[0].valorMensal = 1e20)],
    ['saldo com fração', /centavos inteiros/, (c) => (c.dados.ajuste.valor = 0.5)],
    ['orçamento zero', /centavos inteiros/, (c) => (c.dados.categorias[0].orcamento = 0)],
    ['alvo com fração', /centavos inteiros/, (c) => (c.dados.metas[0].alvo = 1.1)],
    ['31/02', /data que não existe \(31\/02\/2026\)/, (c) => (c.dados.lancamentos[0].data = '2026-02-31')],
    ['29/02 em ano comum', /data que não existe/, (c) => (c.dados.lancamentos[0].data = '2026-02-29')],
    ['data em outro formato', /data que não existe/, (c) => (c.dados.lancamentos[0].data = '08/12/2026')],
    ['criadoEm em 31/02', /data que não existe/, (c) => (c.dados.lancamentos[0].criadoEm = '2026-02-31T10:00:00.000Z')],
    ['dataMudouEm inválida', /data que não existe/, (c) => (c.dados.lancamentos[0].dataMudouEm = 1)],
    ['definidoEm inválido', /data que não existe/, (c) => (c.dados.ajuste.definidoEm = '')],
    ['mês 13', /data que não existe/, (c) => (c.dados.metas[0].pulados = ['2026-13'])],
    ['mesConta inválido', /data que não existe/, (c) => (c.dados.lancamentos[1].mesConta = '2026-1')],
    ['desde inválido', /data que não existe/, (c) => (c.dados.contas[0].desde = 202612)],
    ['dia 32', /danificada/, (c) => (c.dados.contas[0].diaVencimento = 32)],
    ['tipo desconhecido', /danificada/, (c) => (c.dados.lancamentos[0].tipo = 'despesa')],
    ['descrição que não é texto', /danificada/, (c) => (c.dados.lancamentos[0].descricao = {})],
    ['vínculo que não é texto', /danificada/, (c) => (c.dados.lancamentos[0].categoriaId = 5)],
    ['foraDoSaldo falso', /danificada/, (c) => (c.dados.lancamentos[0].foraDoSaldo = 'sim')],
    ['ícone que o app não tem', /danificada/, (c) => (c.dados.categorias[0].icone = 'constructor')],
    ['cor que o app não tem', /danificada/, (c) => (c.dados.categorias[0].cor = 'toString')],
    ['id vazio', /danificada/, (c) => (c.dados.metas[0].id = '')],
    ['id repetido em lançamentos', /repetido/, (c) => (c.dados.lancamentos[1].id = 'l1')],
    ['id repetido em contas', /repetido/, (c) => (c.dados.contas[1].id = 'c1')],
    ['id repetido em metas', /repetido/, (c) => (c.dados.metas[1].id = 'm1')],
    ['id repetido em categorias', /repetido/, (c) => (c.dados.categorias[1].id = c.dados.categorias[0].id)],
    ['sem "Outros"', /falta a categoria "Outros"/, (c) => c.dados.categorias.pop()],
    ['versão antiga com lixo', /danificada/, (c) => { c.versao = 1; c.dados = { ajuste: null, contas: 5, lancamentos: 'x' }; }],
  ])('%s', (_, esperado, mudar) => expect(motivo(com(mudar))).toMatch(esperado));
});

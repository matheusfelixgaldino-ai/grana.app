import { describe, expect, it } from 'vitest';
import { CATEGORIAS_INICIAIS } from '@/lib/categorias/catalogo';
import { gerarDemo } from '@/lib/dados/demo';
import type { Lancamento } from '@/lib/folego/tipos';
import { decidirExemplo, ROTA_EXEMPLO, temDadosProprios } from '@/lib/landing/exemplo';

describe('decidirExemplo', () => {
  it('sem dados, ?exemplo carrega o demo e limpa a URL', () => {
    expect(decidirExemplo('?exemplo', false)).toEqual({ carregar: true, limpar: true });
  });
  it('com dados da pessoa, nunca troca pelo demo, mas limpa a URL', () => {
    expect(decidirExemplo('?exemplo', true)).toEqual({ carregar: false, limpar: true });
  });
  it('sem o parâmetro, não faz nada', () => {
    expect(decidirExemplo('', false)).toEqual({ carregar: false, limpar: false });
    expect(decidirExemplo('?categoria=comida', false)).toEqual({ carregar: false, limpar: false });
  });
  it('a rota do botão da apresentação usa o parâmetro', () => {
    expect(decidirExemplo(new URL(ROTA_EXEMPLO, 'http://x').search, false).carregar).toBe(true);
  });
});

describe('temDadosProprios', () => {
  const vazio = { ajuste: null, contas: [], lancamentos: [], categorias: CATEGORIAS_INICIAIS, demo: false };
  const gasto: Lancamento = { id: 'g1', tipo: 'gasto', valor: 1000, data: '2026-12-01', descricao: 'Pão', criadoEm: '2026-12-01T10:00:00Z' };

  it('estado novo não tem dados', () => {
    expect(temDadosProprios(vazio)).toBe(false);
  });
  it('categorias iniciais copiadas (outra referência, mesmo conteúdo) não contam', () => {
    expect(temDadosProprios({ ...vazio, categorias: structuredClone(CATEGORIAS_INICIAIS) })).toBe(false);
  });
  it('saldo, um lançamento, uma conta ou categorias mudadas contam, mesmo sem saldo', () => {
    expect(temDadosProprios({ ...vazio, ajuste: { valor: 100, definidoEm: '2026-12-01T10:00:00Z' } })).toBe(true);
    expect(temDadosProprios({ ...vazio, lancamentos: [gasto] })).toBe(true);
    expect(temDadosProprios({ ...vazio, contas: [{ id: 'c', descricao: 'Luz', valor: 100, diaVencimento: 5 }] })).toBe(true);
    expect(temDadosProprios({ ...vazio, categorias: CATEGORIAS_INICIAIS.slice(1) })).toBe(true);
    expect(temDadosProprios({ ...vazio, categorias: CATEGORIAS_INICIAIS.map((c) => (c.id === 'lazer' ? { ...c, nome: 'Rolê' } : c)) })).toBe(true);
  });
  it('uma meta de economia sozinha também conta (Fase 5)', () => {
    expect(temDadosProprios({ ...vazio, metas: [] })).toBe(false);
    expect(temDadosProprios({ ...vazio, metas: [{ id: 'm', nome: 'Viagem', valorMensal: 10000 }] })).toBe(true);
  });
  describe('com o exemplo já aberto', () => {
    const demo = gerarDemo('2026-12-27', new Date('2026-12-27T12:00:00-03:00'));
    const noExemplo = { ...demo, metas: [], demo: true, origemExemplo: { ajuste: demo.ajuste, categorias: demo.categorias } };

    it('só o exemplo: nada da pessoa, então pode recarregar (com a data de hoje)', () => {
      expect(temDadosProprios(noExemplo)).toBe(false);
    });
    it('um lançamento da pessoa conta como dados: recarregar o apagaria', () => {
      expect(temDadosProprios({ ...noExemplo, lancamentos: [...demo.lancamentos, gasto] })).toBe(true);
    });
    it('uma meta ou um orçamento mudado pela pessoa contam como dados', () => {
      expect(temDadosProprios({ ...noExemplo, metas: [{ id: 'm', nome: 'Viagem', valorMensal: 100 }] })).toBe(true);
      const categorias = demo.categorias.map((c) => (c.id === 'comida' ? { ...c, orcamento: 12_345 } : c));
      expect(temDadosProprios({ ...noExemplo, categorias })).toBe(true);
    });
    it('remover algo do exemplo ou pagar uma conta dele não é dado da pessoa: recarregar é aceitável', () => {
      expect(temDadosProprios({ ...noExemplo, lancamentos: demo.lancamentos.slice(1) })).toBe(false);
      expect(temDadosProprios({ ...noExemplo, contas: demo.contas.slice(1) })).toBe(false);
      const pagou = { ...gasto, id: 'pagou', contaFixaId: 'demo-streaming' };
      expect(temDadosProprios({ ...noExemplo, lancamentos: [...demo.lancamentos, pagou] })).toBe(false);
    });
  });
});

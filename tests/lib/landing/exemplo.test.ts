import { describe, expect, it } from 'vitest';
import { CATEGORIAS_INICIAIS } from '@/lib/categorias/catalogo';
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
  it('com o exemplo já aberto, carregar de novo apagaria o que a pessoa lançou nele: conta como dados', () => {
    expect(temDadosProprios({ ...vazio, lancamentos: [gasto], demo: true })).toBe(true);
    expect(temDadosProprios({ ...vazio, demo: true })).toBe(true);
  });
});

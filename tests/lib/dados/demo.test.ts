import { describe, expect, it } from 'vitest';
import { gerarDemo } from '@/lib/dados/demo';
import { calcularFolego } from '@/lib/folego/calculo';
import { CATEGORIAS_INICIAIS } from '@/lib/categorias/catalogo';
import { ondeMaisGastei } from '@/lib/categorias/resumo';
import { gastoNoMes, resumirOrcamento } from '@/lib/orcamento/calculo';
import { hojeLocal } from '@/lib/datas';

const AGORA = '2026-12-08T12:00:00-03:00';

describe('gerarDemo', () => {
  it.each([
    ['2026-12-01', '2026-12-01T09:00:00-03:00'],
    ['2026-12-08', AGORA],
    ['2026-12-19', '2026-12-19T20:00:00-03:00'],
    ['2026-12-31', '2026-12-31T08:00:00-03:00'],
    ['2027-02-14', '2027-02-14T12:00:00-03:00'],
  ])('fica "no limite", perto de 95%% de cobertura, em %s', (hoje, agora) => {
    const r = calcularFolego({ ...gerarDemo(hoje, new Date(agora)), hoje });
    expect(r.estado).toBe('no-limite');
    expect(r.cobertura).toBeGreaterThan(0.94);
    expect(r.cobertura).toBeLessThan(0.96);
  });

  it('já tem gastos de hoje descontados da cota', () => {
    const r = calcularFolego({ ...gerarDemo('2026-12-08', new Date(AGORA)), hoje: '2026-12-08' });
    expect(r.gastoHoje).toBeGreaterThan(0);
    expect(r.restanteHoje).toBeLessThan(r.cotaDoDia);
    expect(r.restanteHoje).toBeGreaterThan(0);
  });

  it('usa valores variados e realistas para o público jovem', () => {
    const { lancamentos, contas } = gerarDemo('2026-12-08', new Date(AGORA));
    const tem = (descricao: string, valor: number) =>
      lancamentos.some((l) => l.descricao === descricao && l.valor === valor);
    expect(tem('Lanche', 1890)).toBe(true);
    expect(tem('Ônibus', 440)).toBe(true);
    expect(tem('Mercado', 8735)).toBe(true);
    expect(lancamentos.some((l) => l.tipo === 'entrada')).toBe(true);
    expect(new Set(lancamentos.map((l) => l.valor)).size).toBeGreaterThan(10);
    expect(contas.map((c) => c.descricao)).toEqual(expect.arrayContaining(['Celular', 'Academia', 'Streaming']));
  });

  it('marca como pagas as contas que já venceram no mês', () => {
    const { lancamentos, contas } = gerarDemo('2026-12-19', new Date('2026-12-19T20:00:00-03:00'));
    const celular = contas.find((c) => c.descricao === 'Celular')!;
    const academia = contas.find((c) => c.descricao === 'Academia')!;
    expect(lancamentos.some((l) => l.contaFixaId === celular.id && l.data === '2026-12-12')).toBe(true);
    expect(lancamentos.some((l) => l.contaFixaId === academia.id)).toBe(false);
  });

  it('é determinístico', () => {
    const a = gerarDemo('2026-12-08', new Date(AGORA));
    const b = gerarDemo('2026-12-08', new Date(AGORA));
    expect(a).toEqual(b);
  });

  it('traz as categorias iniciais, e todo gasto variável tem uma delas', () => {
    const demo = gerarDemo('2026-12-15', new Date('2026-12-15T12:00:00-03:00'));
    // O orçamento de Comida tem teste próprio, abaixo.
    expect(demo.categorias.map((c) => ({ ...c, orcamento: undefined }))).toEqual(CATEGORIAS_INICIAIS);
    const ids = new Set(CATEGORIAS_INICIAIS.map((c) => c.id));
    const variaveis = demo.lancamentos.filter((l) => l.tipo === 'gasto' && !l.contaFixaId);
    for (const l of variaveis) expect(ids.has(l.categoriaId!), l.descricao).toBe(true);
    expect(variaveis.some((l) => l.categoriaId === 'outros')).toBe(false);
    for (const l of demo.lancamentos.filter((x) => x.tipo === 'entrada' || x.contaFixaId)) expect(l.categoriaId).toBeUndefined();
  });

  it('onde mais foi em 15/12: Comida, Mercado e Transporte no topo', () => {
    const demo = gerarDemo('2026-12-15', new Date('2026-12-15T12:00:00-03:00'));
    const topo = ondeMaisGastei(demo.lancamentos, demo.categorias, '2026-12-15').slice(0, 3).map((i) => i.categoria.id);
    expect(new Set(topo)).toEqual(new Set(['comida', 'mercado', 'transporte']));
  });
});


describe('gerarDemo: orçamento', () => {
  const dias = (inicio: string, n: number) =>
    Array.from({ length: n }, (_, i) => {
      const d = new Date(`${inicio}T12:00:00-03:00`);
      d.setDate(d.getDate() + i);
      return d;
    });

  it('só Comida tem orçamento, e ele fica sem aviso em qualquer dia do mês', () => {
    for (const agora of [...dias('2026-12-01', 31), ...dias('2027-02-01', 28)]) {
      const hoje = hojeLocal(agora);
      const demo = gerarDemo(hoje, agora);
      expect(demo.categorias.filter((c) => c.orcamento).map((c) => c.id)).toEqual(['comida']);
      const comida = demo.categorias.find((c) => c.id === 'comida')!;
      expect(comida.orcamento! % 1000).toBe(0);
      const r = resumirOrcamento(comida.orcamento!, gastoNoMes(demo.lancamentos, demo.categorias, 'comida', hoje), hoje);
      expect(r.estado).toBe('sem-aviso');
    }
  });
});

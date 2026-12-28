import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { PainelMes } from '@/components/PainelMes';
import { calcularFolego } from '@/lib/folego/calculo';
import type { AjusteSaldo, ContaFixa, Lancamento } from '@/lib/folego/tipos';
import { congelarHoje, HOJE } from '../helpers/dados';

beforeEach(congelarHoje);
afterEach(() => void vi.useRealTimers());

const AJUSTE: AjusteSaldo = { valor: 60000, definidoEm: '2026-12-03T08:00:00-03:00' };
let n = 0;
const lanc = (dia: number, valor: number, extra: Partial<Lancamento> = {}): Lancamento => {
  const data = `2026-12-${String(dia).padStart(2, '0')}`;
  return { id: `p${n++}`, tipo: 'gasto', valor, data, descricao: 'Café', criadoEm: `${data}T12:00:00-03:00`, ...extra };
};
const LANCAMENTOS = [
  lanc(4, 3000, { descricao: 'Mercado' }),
  lanc(6, 9000, { descricao: 'Academia', contaFixaId: 'academia' }),
  lanc(6, 1500, { descricao: 'Lanche' }),
  lanc(6, 440, { descricao: 'Ônibus' }),
  lanc(8, 750),
];
function montar(lancamentos = LANCAMENTOS, e: { ajuste?: AjusteSaldo; contas?: ContaFixa[]; temMetas?: boolean } = {}) {
  const ajuste = e.ajuste ?? AJUSTE;
  const resumo = calcularFolego({ ajuste, contas: e.contas ?? [], lancamentos, hoje: HOJE });
  return render(<PainelMes resumo={resumo} ajuste={ajuste} lancamentos={lancamentos} hoje={HOJE} temMetas={e.temMetas ?? false} />);
}
const controle = () => screen.getByRole('slider', { name: 'Dia do mês' });
const leitura = () => screen.getByTestId('leitura-do-dia').textContent!.replace(/\u00a0/g, ' ');
const falado = () => controle().getAttribute('aria-valuetext')!.replace(/\u00a0/g, ' ');
const texto = (inicio: RegExp) => screen.getByText(inicio).textContent!.replace(/\u00a0/g, ' ');
const parte = (c: HTMLElement, nome: string) => c.querySelector(`[data-parte="${nome}"]`);

it('começa em hoje, com a média, a previsão e nenhuma violação no axe', async () => {
  const { container } = montar();
  expect(screen.getByRole('heading', { level: 2, name: 'Seu mês, dia a dia' })).toBeInTheDocument();
  // 30,00 + 15,00 + 4,40 + 7,50 = 56,90 em 6 dias (3 a 8/12).
  expect(texto(/^Média/)).toBe(
    'Média de R$ 9,48 por dia nos últimos 6 dias, sem contar contas fixas. Tracejado: previsão do saldo, já contando o que ainda vence.',
  );
  expect(leitura()).toBe('HojeCaféGastouR$ 7,50SaldoR$ 453,10');
  expect(falado()).toBe('8 de dezembro: gastou R$ 7,50, saldo R$ 453,10');
  expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  expect(await axe(container)).toHaveNoViolations();
});

describe('textos da média', () => {
  it('com metas', () => {
    montar(undefined, { temMetas: true });
    expect(texto(/^Média/)).toContain('sem contar contas fixas e metas.');
  });
  it('com 1 dia de dados', () => {
    montar([lanc(8, 750)], { ajuste: { valor: 90000, definidoEm: '2026-12-08T08:00:00-03:00' } });
    expect(texto(/^Média/)).toMatch(/^Média de R\$ 7,50 por dia, com 1 dia de dados\. Tracejado/);
  });
  it('sem gasto no período: sem média nem previsão, no texto e no desenho', () => {
    const { container } = montar([lanc(5, 9000, { contaFixaId: 'x' })]);
    expect(screen.queryByText(/Média|Tracejado/)).not.toBeInTheDocument();
    expect(parte(container, 'media')).toBeNull();
    expect(parte(container, 'previsao')).toBeNull();
  });
  it('sem disponível: a média fica, a previsão não', () => {
    const { container } = montar(undefined, { contas: [{ id: 'c', descricao: 'Aluguel', valor: 90000, diaVencimento: 20 }] });
    expect(texto(/^Média/)).not.toContain('Tracejado');
    expect(parte(container, 'previsao')).toBeNull();
    expect(parte(container, 'media')).not.toBeNull();
  });
});

it('sem lançamento no mês: só o título e a frase', () => {
  montar([lanc(4, 100, { data: '2026-11-20' })]);
  expect(screen.getByRole('heading', { name: 'Seu mês, dia a dia' })).toBeInTheDocument();
  expect(screen.getByText('Quando você registrar o primeiro gasto do mês, ele aparece aqui, dia a dia.')).toBeInTheDocument();
  expect(screen.queryByRole('slider')).not.toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});

describe('escolher o dia', () => {
  it('teclado: setas mudam um dia, Home e End vão às pontas, e nada passa delas', () => {
    montar();
    const tecla = (key: string) => fireEvent.keyDown(controle(), { key });
    expect(controle()).toHaveAttribute('tabindex', '0');
    expect(controle()).toHaveAttribute('aria-valuemin', '3');
    expect(controle()).toHaveAttribute('aria-valuemax', '8');
    tecla('ArrowRight');
    expect(controle()).toHaveAttribute('aria-valuenow', '8');
    tecla('ArrowLeft');
    expect(controle()).toHaveAttribute('aria-valuenow', '7');
    expect(leitura()).toBe('07/12Nenhum lançamentoGastouR$ 0,00SaldoR$ 460,60');
    tecla('ArrowDown');
    expect(falado()).toBe('6 de dezembro: gastou R$ 19,40, saldo R$ 460,60');
    expect(leitura()).toBe('06/12Academia (conta fixa), Lanche e mais 1GastouR$ 19,40SaldoR$ 460,60');
    tecla('Home');
    tecla('ArrowLeft');
    expect(controle()).toHaveAttribute('aria-valuenow', '3');
    tecla('ArrowUp');
    expect(controle()).toHaveAttribute('aria-valuenow', '4');
    tecla('End');
    expect(controle()).toHaveAttribute('aria-valuenow', '8');
  });

  it('a coluna do dia escolhido fica na cor da ação; as outras, em série', () => {
    const { container } = montar();
    const coluna = (dia: number) => container.querySelector(`[data-coluna="${dia}"]`);
    expect(coluna(8)).toHaveClass('fill-acao');
    expect(coluna(4)).toHaveClass('fill-serie');
    expect(coluna(7)).toBeNull();
    for (let i = 0; i < 4; i++) fireEvent.keyDown(controle(), { key: 'ArrowLeft' });
    expect(coluna(4)).toHaveClass('fill-acao');
    expect(coluna(8)).toHaveClass('fill-serie');
  });

  it('um gasto novo aparece no dia de hoje sem mexer em nada', () => {
    const { rerender } = montar();
    const lancamentos = [...LANCAMENTOS, lanc(8, 1000, { descricao: 'Pão', criadoEm: '2026-12-08T13:00:00-03:00' })];
    const resumo = calcularFolego({ ajuste: AJUSTE, contas: [], lancamentos, hoje: HOJE });
    rerender(<PainelMes resumo={resumo} ajuste={AJUSTE} lancamentos={lancamentos} hoje={HOJE} temMetas={false} />);
    expect(leitura()).toBe('HojeCafé, PãoGastouR$ 17,50SaldoR$ 443,10');
  });
});

it('saldo negativo: sinal "−" e linha do zero mais forte', () => {
  const { container } = montar(undefined, { ajuste: { ...AJUSTE, valor: 10000 } });
  expect(falado()).toBe('8 de dezembro: gastou R$ 7,50, saldo negativo de R$ 46,90');
  expect(leitura()).toContain('Saldo−R$ 46,90');
  expect(screen.getByRole('row', { name: /^08\/12/ })).toHaveTextContent(/negativo de R\$\s46,90/);
  expect(container.querySelectorAll('.stroke-linha-forte')).toHaveLength(1);
});

it('tabela para leitor de tela com os dias que têm dados', () => {
  montar();
  const tabela = screen.getByRole('table', { name: 'Gastos e saldo por dia' });
  const linhas = within(tabela).getAllByRole('row').map((l) => l.textContent!.replace(/\u00a0/g, ' '));
  expect(linhas).toHaveLength(7);
  expect(linhas[0]).toBe('DiaGastosSaldo');
  expect(linhas[2]).toBe('04/12R$ 30,00R$ 570,00');
  expect(tabela.parentElement).toHaveClass('sr-only');
});

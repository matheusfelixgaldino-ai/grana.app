import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Inicio from '@/app/(app)/page';
import { useGrana } from '@/lib/dados/store';
import { hojeLocal } from '@/lib/datas';
import { saldoAtual } from '@/lib/folego/saldo';
import type { ContaFixa } from '@/lib/folego/tipos';
import { renderNoApp as render } from '../helpers/render';
import { semear } from '../helpers/dados';

const ajuste = { valor: 100000, definidoEm: '2026-12-28T10:00:00-03:00' };
const ALUGUEL: ContaFixa = { id: 'aluguel', descricao: 'Aluguel', valor: 60000, diaVencimento: 30, desde: '2026-12' };
const em = (dia: string) => vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${dia}T12:00:00-03:00`) });
const itens = (nome: string) => within(screen.getByRole('region', { name: nome })).getAllByRole('listitem');
const botao = (name: string | RegExp) => screen.getByRole('button', { name });
const saldo = () => saldoAtual(ajuste, useGrana.getState().lancamentos, hojeLocal());

beforeEach(() => em('2027-01-01'));
afterEach(() => vi.useRealTimers());

describe('Início: conta atrasada', () => {
  it('01/01: faltam R$ 200,00, a seção vira "Ainda falta pagar" e o atraso vem primeiro, dito em texto', async () => {
    semear({ ajuste, contas: [ALUGUEL] });
    const { container } = render(<Inicio />);
    expect(screen.getByText('Faltam 200 reais para fechar o mês')).toBeInTheDocument();
    expect(screen.getByText('As contas a pagar já passam do seu saldo.')).toBeInTheDocument();
    const [atraso, doMes] = itens('Ainda falta pagar');
    expect(within(atraso).getByText('Atrasada: venceu em 30/12')).toBeInTheDocument();
    expect(within(doMes).getByText('vence dia 30')).toBeInTheDocument();
    expect(within(doMes).queryByText(/Já tinha saído/)).toBeNull();
    // A mesma conta em dois meses: cada botão diz de qual ele é.
    const nomes = screen.getAllByRole('button').map((b) => b.textContent);
    expect(new Set(nomes).size).toBe(nomes.length);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('"Marcar como paga" quita só dezembro, com a data de hoje, sai do saldo e tem Desfazer', async () => {
    em('2027-01-02');
    semear({ ajuste, contas: [ALUGUEL] });
    render(<Inicio />);
    await userEvent.click(botao('Marcar como paga: Aluguel, venceu em 30/12'));
    expect(useGrana.getState().lancamentos).toMatchObject([{ contaFixaId: 'aluguel', mesConta: '2026-12', data: '2027-01-02', valor: 60000 }]);
    expect(saldo()).toBe(40000);
    expect(itens('Ainda vence este mês')).toHaveLength(1);
    expect(screen.getByText('Faltam 200 reais para fechar o mês')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ainda vence este mês' })).toHaveFocus();
    await userEvent.click(botao('Desfazer'));
    expect(useGrana.getState().lancamentos).toEqual([]);
    expect(itens('Ainda falta pagar')).toHaveLength(2);
  });

  it('"Já tinha saído do saldo" quita sem descontar de novo: R$ 1.000,00 de saldo, R$ 12,90 por dia, e tem Desfazer', async () => {
    semear({ ajuste, contas: [ALUGUEL] });
    render(<Inicio />);
    await userEvent.click(botao('Já tinha saído do saldo: Aluguel, venceu em 30/12'));
    expect(saldo()).toBe(100000);
    expect(screen.getByText('Você pode gastar hoje 12 reais e 90 centavos por dia')).toBeInTheDocument();
    await userEvent.click(botao('Desfazer'));
    expect(screen.getByText('Faltam 200 reais para fechar o mês')).toBeInTheDocument();
  });

  it('conta do mês atual: depois do vencimento, "venceu dia 5"; marcar como paga tem Desfazer', async () => {
    em('2026-12-08');
    const conta = { ...ALUGUEL, diaVencimento: 5 };
    semear({ ajuste: { ...ajuste, definidoEm: '2026-12-01T10:00:00-03:00' }, contas: [conta, { ...conta, id: 'hoje', descricao: 'Luz', diaVencimento: 8 }] });
    render(<Inicio />);
    expect(itens('Ainda vence este mês').map((i) => i.textContent)).toEqual([expect.stringContaining('venceu dia 5'), expect.stringContaining('vence dia 8')]);
    await userEvent.click(botao(/^Marcar como paga: Aluguel/));
    expect(useGrana.getState().lancamentos).toMatchObject([{ mesConta: '2026-12' }]);
    await userEvent.click(botao('Desfazer'));
    expect(itens('Ainda vence este mês')).toHaveLength(2);
  });

  it('dia 31 em fevereiro aparece como dia 28', () => {
    em('2027-02-10');
    semear({ ajuste, contas: [{ ...ALUGUEL, diaVencimento: 31, desde: '2027-02' }] });
    render(<Inicio />);
    expect(screen.getByText('vence dia 28')).toBeInTheDocument();
  });

  it('dois meses sem pagar: excluir a conta tira os atrasos, e restaurar traz tudo de volta', () => {
    em('2027-02-10');
    semear({ ajuste, contas: [ALUGUEL] });
    const { unmount } = render(<Inicio />);
    expect(itens('Ainda falta pagar').map((i) => /venceu em \S{5}|vence dia \d+/.exec(i.textContent!)![0])).toEqual(['venceu em 30/12', 'venceu em 30/01', 'vence dia 28']);
    unmount();
    useGrana.getState().removerConta('aluguel');
    const semConta = render(<Inicio />);
    expect(screen.queryByText(/Atrasada/)).toBeNull();
    semConta.unmount();
    useGrana.getState().restaurarConta(ALUGUEL);
    render(<Inicio />);
    expect(itens('Ainda falta pagar')).toHaveLength(3);
  });

  it('atraso de um ano ou mais leva o ano, para não se confundir com o do mesmo mês', () => {
    em('2027-12-31');
    semear({ ajuste, contas: [ALUGUEL] });
    render(<Inicio />);
    expect(screen.getByText('Atrasada: venceu em 30/12/2026')).toBeInTheDocument();
    expect(screen.getByText('Atrasada: venceu em 30/11')).toBeInTheDocument();
  });
});

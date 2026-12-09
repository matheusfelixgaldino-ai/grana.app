import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import Ajustes from '@/app/ajustes/page';
import { useGrana } from '@/lib/dados/store';
import { AJUSTE, congelarHoje, semear } from '../helpers/dados';

beforeEach(() => {
  congelarHoje();
  semear({ ajuste: AJUSTE });
});
afterEach(() => vi.useRealTimers());

describe('Ajustes', () => {
  it('tem as seções de saldo, contas fixas e CSV', async () => {
    const { container } = render(<Ajustes />);
    for (const nome of ['Saldo', 'Contas fixas', 'Seus dados (CSV)']) {
      expect(screen.getByRole('heading', { level: 2, name: nome })).toBeInTheDocument();
    }
    expect(screen.getByText('R$ 3.000,00')).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('atualiza o saldo', async () => {
    render(<Ajustes />);
    await userEvent.type(screen.getByLabelText('Novo saldo'), '1.500,00');
    await userEvent.click(screen.getByRole('button', { name: 'Atualizar saldo' }));
    expect(useGrana.getState().ajuste?.valor).toBe(150000);
  });

  it('adiciona conta fixa e lista', async () => {
    render(<Ajustes />);
    const secao = screen.getByRole('region', { name: 'Contas fixas' });
    await userEvent.type(within(secao).getByLabelText('Descrição'), 'Internet');
    await userEvent.type(within(secao).getByLabelText('Valor'), '99,90');
    await userEvent.type(within(secao).getByLabelText('Dia do vencimento'), '15');
    await userEvent.click(within(secao).getByRole('button', { name: 'Adicionar conta' }));
    const item = within(within(secao).getByRole('list')).getByRole('listitem');
    expect(item).toHaveTextContent('Internet');
    expect(item).toHaveTextContent('dia 15');
    expect(item).toHaveTextContent('R$ 99,90');
  });

  it.each(['0', '32'])('dia do vencimento %s é inválido', async (dia) => {
    render(<Ajustes />);
    const secao = screen.getByRole('region', { name: 'Contas fixas' });
    await userEvent.type(within(secao).getByLabelText('Descrição'), 'X');
    await userEvent.type(within(secao).getByLabelText('Valor'), '10');
    await userEvent.type(within(secao).getByLabelText('Dia do vencimento'), dia);
    await userEvent.click(within(secao).getByRole('button', { name: 'Adicionar conta' }));
    expect(within(secao).getByLabelText('Dia do vencimento')).toHaveAccessibleDescription('Escolha um dia entre 1 e 31');
    expect(useGrana.getState().contas).toEqual([]);
  });
});

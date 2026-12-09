import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import Lancamentos from '@/app/lancamentos/page';
import { useGrana } from '@/lib/dados/store';
import { AJUSTE, congelarHoje, semear } from '../helpers/dados';

beforeEach(() => {
  congelarHoje();
  semear({ ajuste: AJUSTE });
});
afterEach(() => vi.useRealTimers());

describe('Lançamentos', () => {
  it('formulário com tipo, valor, descrição e data de hoje', async () => {
    const { container } = render(<Lancamentos />);
    expect(screen.getByRole('radio', { name: 'Gasto' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Entrada' })).not.toBeChecked();
    expect(screen.getByLabelText('Data')).toHaveValue('2026-12-08');
    expect(screen.getByText('Nenhum lançamento ainda.')).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('salva um gasto e lista com data, sinal e número tabular', async () => {
    render(<Lancamentos />);
    await userEvent.type(screen.getByLabelText('Valor'), '45,90');
    await userEvent.type(screen.getByLabelText('Descrição'), 'Mercado');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    const lista = screen.getByRole('list', { name: 'Histórico' });
    const item = within(lista).getByRole('listitem');
    expect(within(item).getByText('Mercado')).toBeInTheDocument();
    expect(within(item).getByText('08/12')).toBeInTheDocument();
    const valor = within(item).getByText('−R$ 45,90');
    expect(valor).toHaveClass('valor');
    expect(screen.getByRole('status')).toHaveTextContent('Lançamento salvo');
    expect(screen.getByLabelText('Valor')).toHaveValue('');
  });

  it('entrada aparece com +; lista ordenada por data desc', async () => {
    semear({
      ajuste: AJUSTE,
      lancamentos: [
        { id: 'a', tipo: 'gasto', valor: 1000, data: '2026-12-01', descricao: 'Antigo', criadoEm: AJUSTE.definidoEm },
        { id: 'b', tipo: 'entrada', valor: 50000, data: '2026-12-05', descricao: 'Bico', criadoEm: AJUSTE.definidoEm },
      ],
    });
    render(<Lancamentos />);
    const itens = within(screen.getByRole('list', { name: 'Histórico' })).getAllByRole('listitem');
    expect(itens.map((i) => i.textContent)).toEqual([
      expect.stringContaining('Bico'),
      expect.stringContaining('Antigo'),
    ]);
    expect(within(itens[0]).getByText('+R$ 500,00')).toBeInTheDocument();
  });

  it('valor inválido mostra erro ligado ao campo e não salva', async () => {
    render(<Lancamentos />);
    await userEvent.type(screen.getByLabelText('Valor'), 'abc');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(screen.getByLabelText('Valor')).toHaveAccessibleDescription('Digite um valor, por exemplo 12,50');
    expect(screen.getByLabelText('Valor')).toHaveAttribute('aria-invalid', 'true');
    expect(useGrana.getState().lancamentos).toEqual([]);
  });

  it('remover pede confirmação', async () => {
    semear({ ajuste: AJUSTE, lancamentos: [{ id: 'a', tipo: 'gasto', valor: 1000, data: '2026-12-01', descricao: 'Café', criadoEm: AJUSTE.definidoEm }] });
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    render(<Lancamentos />);
    const botao = screen.getByRole('button', { name: 'Remover Café' });
    await userEvent.click(botao);
    expect(useGrana.getState().lancamentos).toHaveLength(1);
    await userEvent.click(botao);
    expect(confirmar).toHaveBeenCalledWith('Remover "Café"?');
    expect(useGrana.getState().lancamentos).toEqual([]);
  });
});

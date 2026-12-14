import { act, fireEvent, screen, within } from '@testing-library/react';
import { renderNoApp as render } from '../helpers/render';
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
  it('virada do dia com o app aberto: a data do formulário vira o novo hoje', () => {
    render(<Lancamentos />);
    act(() => {
      vi.setSystemTime(new Date('2026-12-09T07:00:00-03:00'));
      window.dispatchEvent(new Event('focus'));
    });
    expect(screen.getByLabelText('Data')).toHaveValue('2026-12-09');
  });

  it('virada do dia: data escolhida pela pessoa não é trocada', () => {
    render(<Lancamentos />);
    fireEvent.change(screen.getByLabelText('Data'), { target: { value: '2026-12-01' } });
    act(() => {
      vi.setSystemTime(new Date('2026-12-09T07:00:00-03:00'));
      window.dispatchEvent(new Event('focus'));
    });
    expect(screen.getByLabelText('Data')).toHaveValue('2026-12-01');
  });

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
    expect(screen.getByText('Lançamento salvo')).toHaveAttribute('role', 'status');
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

  it('remover tira na hora e oferece Desfazer, sem diálogo', async () => {
    const cafe = { id: 'a', tipo: 'gasto' as const, valor: 1000, data: '2026-12-01', descricao: 'Café', criadoEm: AJUSTE.definidoEm };
    semear({ ajuste: AJUSTE, lancamentos: [cafe] });
    const confirmar = vi.spyOn(window, 'confirm');
    render(<Lancamentos />);
    await userEvent.click(screen.getByRole('button', { name: 'Remover Café' }));
    expect(confirmar).not.toHaveBeenCalled();
    expect(useGrana.getState().lancamentos).toEqual([]);
    expect(screen.getByRole('status', { name: 'Aviso' })).toHaveTextContent('"Café" removido');
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(useGrana.getState().lancamentos).toEqual([cafe]);
    expect(screen.queryByRole('button', { name: 'Desfazer' })).toBeNull();
  });

  it('remover pelo teclado leva o foco ao Desfazer; desfazer devolve o foco à tela', async () => {
    const cafe = { id: 'a', tipo: 'gasto' as const, valor: 1000, data: '2026-12-01', descricao: 'Café', criadoEm: AJUSTE.definidoEm };
    semear({ ajuste: AJUSTE, lancamentos: [cafe] });
    render(<Lancamentos />);
    screen.getByRole('button', { name: 'Remover Café' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Desfazer' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(useGrana.getState().lancamentos).toEqual([cafe]);
    expect(screen.getByRole('heading', { level: 1, name: 'Lançamentos' })).toHaveFocus();
  });

  it('remover com o mouse não rouba o foco (o aviso continua sumindo sozinho)', async () => {
    semear({ ajuste: AJUSTE, lancamentos: [{ id: 'a', tipo: 'gasto', valor: 1000, data: '2026-12-01', descricao: 'Café', criadoEm: AJUSTE.definidoEm }] });
    render(<Lancamentos />);
    await userEvent.click(screen.getByRole('button', { name: 'Remover Café' }));
    expect(screen.getByRole('button', { name: 'Desfazer' })).not.toHaveFocus();
  });

  it('duas remoções seguidas: um aviso só, "2 itens removidos", e Desfazer devolve as duas', async () => {
    const cafe = { id: 'a', tipo: 'gasto' as const, valor: 750, data: '2026-12-01', descricao: 'Café', criadoEm: AJUSTE.definidoEm };
    const onibus = { id: 'b', tipo: 'gasto' as const, valor: 440, data: '2026-12-02', descricao: 'Ônibus', criadoEm: AJUSTE.definidoEm };
    semear({ ajuste: AJUSTE, lancamentos: [cafe, onibus] });
    render(<Lancamentos />);
    await userEvent.click(screen.getByRole('button', { name: 'Remover Café' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remover Ônibus' }));
    expect(screen.getByRole('status', { name: 'Aviso' })).toHaveTextContent('2 itens removidos');
    expect(screen.getAllByRole('button', { name: 'Desfazer' })).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(useGrana.getState().lancamentos.map((l) => l.id).sort()).toEqual(['a', 'b']);
  });

  it('o aviso some depois de 6 segundos e a remoção fica', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-08T12:00:00-03:00') });
    semear({ ajuste: AJUSTE, lancamentos: [{ id: 'a', tipo: 'gasto', valor: 1000, data: '2026-12-01', descricao: 'Café', criadoEm: AJUSTE.definidoEm }] });
    render(<Lancamentos />);
    fireEvent.click(screen.getByRole('button', { name: 'Remover Café' }));
    expect(screen.getByRole('button', { name: 'Desfazer' })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(5900));
    expect(screen.getByRole('button', { name: 'Desfazer' })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(200));
    expect(screen.queryByRole('button', { name: 'Desfazer' })).toBeNull();
    expect(useGrana.getState().lancamentos).toEqual([]);
  });
});

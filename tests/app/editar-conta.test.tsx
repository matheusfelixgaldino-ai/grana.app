import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Ajustes from '@/app/(app)/ajustes/page';
import { useGrana } from '@/lib/dados/store';
import { contasPendentes } from '@/lib/folego/calculo';
import type { ContaFixa } from '@/lib/folego/tipos';
import { AJUSTE, congelarHoje, semear } from '../helpers/dados';
import { renderNoApp as render } from '../helpers/render';

const HOJE = '2026-12-08';
const ALUGUEL: ContaFixa = { id: 'aluguel', descricao: 'Aluguel', valor: 90000, diaVencimento: 5, desde: '2026-10' };
const LUZ: ContaFixa = { id: 'luz', descricao: 'Luz', valor: 12000, diaVencimento: 20, desde: '2026-12' };

beforeEach(() => {
  congelarHoje();
  semear({ ajuste: AJUSTE, contas: [ALUGUEL, LUZ] });
});
afterEach(() => vi.useRealTimers());

const pendentes = () => {
  const { contas, lancamentos } = useGrana.getState();
  return contasPendentes(contas, lancamentos, HOJE);
};

describe('editarConta', () => {
  it('o valor novo vale para o que não foi pago, inclusive atrasos; o pagamento feito fica como está', () => {
    useGrana.getState().marcarContaPaga('aluguel', HOJE, { mes: '2026-10' });
    const pago = useGrana.getState().lancamentos[0];
    useGrana.getState().editarConta('aluguel', { descricao: 'Aluguel novo', valor: 100000, diaVencimento: 10 });
    expect(useGrana.getState().contas[0]).toEqual({ id: 'aluguel', descricao: 'Aluguel novo', valor: 100000, diaVencimento: 10, desde: '2026-10' });
    expect(useGrana.getState().lancamentos).toEqual([pago]);
    expect(pago.valor).toBe(90000);
    // Novembro (atraso) e dezembro, com o valor novo; outubro segue pago.
    expect(pendentes().map((p) => [p.conta.id, p.mes, p.conta.valor])).toEqual([
      ['aluguel', '2026-11', 100000],
      ['aluguel', '2026-12', 100000],
      ['luz', '2026-12', 12000],
    ]);
  });

  it.each([0, -100])('valor %s: nada muda', (valor) => {
    useGrana.getState().editarConta('aluguel', { descricao: 'X', valor, diaVencimento: 10 });
    expect(useGrana.getState().contas).toEqual([ALUGUEL, LUZ]);
  });
});

describe('Ajustes: editar conta fixa', () => {
  const secao = () => within(screen.getByRole('region', { name: 'Contas fixas' }));
  const abrir = (nome = 'Aluguel') => userEvent.click(secao().getByRole('button', { name: `Editar ${nome}` }));

  it('abre preenchido no lugar da linha, diz a que a mudança se aplica e não oferece "Já paguei este mês"', async () => {
    const { container } = render(<Ajustes />);
    expect(secao().queryByRole('button', { name: /^Remover/ })).not.toBeInTheDocument();
    await abrir();
    const form = within(secao().getByRole('form', { name: 'Editar Aluguel' }));
    expect(form.getByLabelText('Descrição')).toHaveFocus();
    expect(form.getByLabelText('Descrição')).toHaveValue('Aluguel');
    expect(form.getByLabelText('Valor')).toHaveValue('900,00');
    expect(form.getByLabelText('Dia do vencimento')).toHaveValue('5');
    expect(form.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(form.getByText('A mudança vale para o que ainda não foi pago, inclusive atrasos. O que já foi pago fica como está.')).toBeInTheDocument();
    expect(secao().getByRole('button', { name: 'Editar Luz' })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('salva, e o foco volta para o "Editar" da conta', async () => {
    render(<Ajustes />);
    await abrir();
    await userEvent.clear(secao().getByLabelText('Valor'));
    await userEvent.type(secao().getByLabelText('Valor'), '950');
    await userEvent.click(secao().getByRole('button', { name: 'Salvar conta' }));
    expect(useGrana.getState().contas[0]).toEqual({ ...ALUGUEL, valor: 95000 });
    expect(secao().getByRole('button', { name: 'Editar Aluguel' })).toHaveFocus();
  });

  it('Cancelar não salva; só um formulário aberto por vez', async () => {
    render(<Ajustes />);
    await abrir();
    await userEvent.type(secao().getByLabelText('Descrição'), ' caro');
    await abrir('Luz');
    expect(secao().getAllByRole('form')).toHaveLength(1);
    await userEvent.click(secao().getByRole('button', { name: 'Cancelar' }));
    expect(useGrana.getState().contas).toEqual([ALUGUEL, LUZ]);
    expect(secao().getByRole('button', { name: 'Editar Luz' })).toHaveFocus();
  });

  it('erro: o foco vai para o campo e nada é salvo', async () => {
    render(<Ajustes />);
    await abrir();
    await userEvent.clear(secao().getByLabelText('Dia do vencimento'));
    await userEvent.click(secao().getByRole('button', { name: 'Salvar conta' }));
    expect(secao().getByLabelText('Dia do vencimento')).toHaveFocus();
    expect(useGrana.getState().contas).toEqual([ALUGUEL, LUZ]);
  });
});

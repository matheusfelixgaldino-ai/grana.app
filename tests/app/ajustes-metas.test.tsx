import { screen, within } from '@testing-library/react';
import { renderNoApp as render } from '../helpers/render';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import Ajustes from '@/app/(app)/ajustes/page';
import { useGrana } from '@/lib/dados/store';
import type { Lancamento, Meta } from '@/lib/folego/tipos';
import { AJUSTE, congelarHoje, semear } from '../helpers/dados';

const VIAGEM: Meta = { id: 'viagem', nome: 'Viagem', valorMensal: 10000, alvo: 300000 };
const guardado = (data: string, valor = 10000): Lancamento => ({
  id: `g-${data}`, tipo: 'gasto', valor, data, descricao: 'Guardar para Viagem', criadoEm: '2026-11-01T00:00:00-03:00', metaId: 'viagem',
});

beforeEach(() => {
  congelarHoje();
  semear({ ajuste: AJUSTE });
});
afterEach(() => vi.useRealTimers());

const secao = () => screen.getByRole('region', { name: 'Metas de economia' });
const linha = (nome: string) => within(within(secao()).getByRole('list')).getAllByRole('listitem').find((li) => within(li).queryByText(nome))!;
const texto = (el: HTMLElement) => el.textContent?.replace(/\u00a0/g, ' ');

describe('Ajustes › Metas de economia', () => {
  it('sem metas: explica em uma frase e oferece "Nova meta", sem lista', () => {
    render(<Ajustes />);
    expect(within(secao()).getByText(/sai do cálculo antes do R\$ por dia/)).toBeInTheDocument();
    expect(within(secao()).getByRole('button', { name: 'Nova meta' })).toBeInTheDocument();
    expect(within(secao()).queryByRole('list')).toBeNull();
  });

  it('vem depois de Contas fixas', () => {
    render(<Ajustes />);
    const contas = screen.getByRole('heading', { name: 'Contas fixas' });
    const metas = screen.getByRole('heading', { name: 'Metas de economia' });
    expect(contas.compareDocumentPosition(metas) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('criar: o formulário abre no lugar, com foco no nome; salvar mostra a meta e devolve o foco', async () => {
    render(<Ajustes />);
    await userEvent.click(screen.getByRole('button', { name: 'Nova meta' }));
    expect(screen.getByLabelText('Nome')).toHaveFocus();
    await userEvent.type(screen.getByLabelText('Nome'), 'Viagem');
    await userEvent.type(screen.getByLabelText('Quanto guardar por mês'), '100');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar meta' }));
    expect(useGrana.getState().metas).toMatchObject([{ nome: 'Viagem', valorMensal: 10000 }]);
    expect(texto(linha('Viagem'))).toMatch(/R\$ 100,00 por mês · falta guardar este mês/);
    expect(texto(linha('Viagem'))).toMatch(/Nada guardado ainda/);
    expect(screen.getByRole('button', { name: 'Nova meta' })).toHaveFocus();
  });

  it('nome vazio ou valor inválido: erro no campo e nada salvo', async () => {
    render(<Ajustes />);
    await userEvent.click(screen.getByRole('button', { name: 'Nova meta' }));
    await userEvent.click(screen.getByRole('button', { name: 'Salvar meta' }));
    expect(screen.getByLabelText('Nome')).toHaveAccessibleDescription('Dê um nome para a meta');
    expect(screen.getByLabelText('Nome')).toHaveFocus();
    await userEvent.type(screen.getByLabelText('Nome'), 'Viagem');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar meta' }));
    expect(screen.getByLabelText('Quanto guardar por mês')).toHaveAccessibleDescription(/Digite um valor/);
    await userEvent.type(screen.getByLabelText('Quanto guardar por mês'), '100');
    await userEvent.type(screen.getByLabelText('Quanto quer juntar (opcional)'), 'abc');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar meta' }));
    expect(screen.getByLabelText('Quanto quer juntar (opcional)')).toHaveAccessibleDescription(/Digite um valor/);
    expect(useGrana.getState().metas).toEqual([]);
  });

  it('"Já guardei este mês" registra o guardado sem tirar do saldo de novo', async () => {
    render(<Ajustes />);
    await userEvent.click(screen.getByRole('button', { name: 'Nova meta' }));
    await userEvent.type(screen.getByLabelText('Nome'), 'Viagem');
    await userEvent.type(screen.getByLabelText('Quanto guardar por mês'), '100');
    await userEvent.type(screen.getByLabelText('Quanto quer juntar (opcional)'), '3000');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Já guardei este mês' }));
    await userEvent.click(screen.getByRole('button', { name: 'Salvar meta' }));
    expect(texto(linha('Viagem'))).toMatch(/guardado este mês/);
    expect(texto(linha('Viagem'))).toMatch(/R\$ 100,00 de R\$ 3\.000,00/);
    expect(within(linha('Viagem')).getByRole('meter', { name: 'Progresso de Viagem' })).toHaveAttribute(
      'aria-valuetext', '100 reais de 3000 reais',
    );
  });

  it('progresso soma todos os meses; sem alvo, só o total; mês pulado aparece como pulado', () => {
    semear({
      ajuste: AJUSTE,
      metas: [VIAGEM, { id: 'reserva', nome: 'Reserva', valorMensal: 5000, pulados: ['2026-12'] }],
      lancamentos: [guardado('2026-10-03'), guardado('2026-11-03', 12000), { ...guardado('2026-11-04', 5000), id: 'r', metaId: 'reserva' }],
    });
    render(<Ajustes />);
    expect(texto(linha('Viagem'))).toMatch(/R\$ 220,00 de R\$ 3\.000,00/);
    expect(within(linha('Viagem')).getByRole('meter')).toHaveAttribute('aria-valuenow', '22000');
    expect(texto(linha('Reserva'))).toMatch(/R\$ 50,00 por mês · pulado este mês/);
    expect(texto(linha('Reserva'))).toMatch(/R\$ 50,00 guardados até agora/);
    expect(within(linha('Reserva')).queryByRole('meter')).toBeNull();
  });

  it('editar muda a contribuição; apagar o alvo tira o alvo; o que já foi guardado fica', async () => {
    semear({ ajuste: AJUSTE, metas: [VIAGEM], lancamentos: [guardado('2026-11-03')] });
    render(<Ajustes />);
    await userEvent.click(screen.getByRole('button', { name: 'Editar Viagem' }));
    expect(screen.getByLabelText('Quanto guardar por mês')).toHaveValue('100,00');
    expect(screen.queryByRole('checkbox', { name: 'Já guardei este mês' })).toBeNull();
    await userEvent.clear(screen.getByLabelText('Quanto guardar por mês'));
    await userEvent.type(screen.getByLabelText('Quanto guardar por mês'), '150');
    await userEvent.clear(screen.getByLabelText('Quanto quer juntar (opcional)'));
    await userEvent.click(screen.getByRole('button', { name: 'Salvar meta' }));
    expect(useGrana.getState().metas[0]).toEqual({ id: 'viagem', nome: 'Viagem', valorMensal: 15000 });
    expect(useGrana.getState().lancamentos).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Editar Viagem' })).toHaveFocus();
  });

  it('excluir avisa que o guardado fica no histórico; Desfazer devolve', async () => {
    semear({ ajuste: AJUSTE, metas: [VIAGEM], lancamentos: [guardado('2026-11-03')] });
    render(<Ajustes />);
    await userEvent.click(screen.getByRole('button', { name: 'Editar Viagem' }));
    await userEvent.click(screen.getByRole('button', { name: 'Excluir meta' }));
    expect(useGrana.getState().metas).toEqual([]);
    expect(useGrana.getState().lancamentos).toHaveLength(1);
    expect(screen.getByText('Viagem excluída. O que você guardou continua no histórico.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(useGrana.getState().metas).toEqual([VIAGEM]);
  });

  it('sem violações de acessibilidade, com lista e formulário aberto', async () => {
    semear({ ajuste: AJUSTE, metas: [VIAGEM], lancamentos: [guardado('2026-11-03')] });
    const { container } = render(<Ajustes />);
    expect(await axe(container)).toHaveNoViolations();
    await userEvent.click(screen.getByRole('button', { name: 'Nova meta' }));
    expect(await axe(container)).toHaveNoViolations();
  });

  it('mês pulado tem saída: "Guardar mesmo assim" registra o guardado deste mês', async () => {
    semear({ ajuste: AJUSTE, metas: [{ ...VIAGEM, pulados: ['2026-12'] }] });
    render(<Ajustes />);
    await userEvent.click(within(linha('Viagem')).getByRole('button', { name: 'Guardar mesmo assim: Viagem' }));
    expect(texto(linha('Viagem'))).toMatch(/guardado este mês/);
    expect(useGrana.getState().lancamentos).toMatchObject([{ metaId: 'viagem', data: '2026-12-08' }]);
    expect(within(linha('Viagem')).queryByRole('button', { name: /Guardar mesmo assim/ })).toBeNull();
    expect(within(linha('Viagem')).getByRole('button', { name: 'Editar Viagem' })).toHaveFocus();
  });
});

import { screen, within } from '@testing-library/react';
import { renderNoApp as render } from '../helpers/render';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import Ajustes from '@/app/(app)/ajustes/page';
import { useGrana } from '@/lib/dados/store';
import { contasPendentes } from '@/lib/folego/calculo';
import { saldoAtual } from '@/lib/folego/saldo';
import { AJUSTE, ALUGUEL, congelarHoje, semear } from '../helpers/dados';

beforeEach(() => {
  congelarHoje();
  semear({ ajuste: AJUSTE });
});
afterEach(() => vi.useRealTimers());

describe('Ajustes', () => {
  it('tem as seções de saldo, contas fixas e CSV', async () => {
    const { container } = render(<Ajustes />);
    for (const nome of ['Saldo', 'Contas fixas', 'Cópia de segurança', 'Planilha (CSV)']) {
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

  it('no exemplo, avisa antes que informar o saldo sai do exemplo, e sai levando só o que é da pessoa (#3)', async () => {
    useGrana.getState().carregarDemo();
    useGrana.getState().adicionarLancamento({ tipo: 'gasto', valor: 1500, data: '2026-12-08', descricao: 'Pão' });
    const { container } = render(<Ajustes />);
    expect(screen.getByText('Saldo do exemplo')).toBeInTheDocument();
    const botao = screen.getByRole('button', { name: 'Atualizar saldo' });
    expect(botao).toHaveAccessibleDescription('Informar o seu saldo encerra o exemplo. O que você criou nele fica, e as mudanças nas categorias também; o resto sai.');
    expect(await axe(container)).toHaveNoViolations();
    await userEvent.type(screen.getByLabelText('Novo saldo'), '800,00');
    await userEvent.click(botao);
    const s = useGrana.getState();
    expect(s).toMatchObject({ demo: false, contas: [] });
    expect(s.ajuste?.valor).toBe(80000);
    expect(s.lancamentos.map((l) => l.descricao)).toEqual(['Pão']);
    expect(screen.queryByText(/encerra o exemplo/)).not.toBeInTheDocument();
    // A faixa some: quem usa leitor de tela fica sabendo que o exemplo acabou.
    expect(screen.getByText('Você saiu do exemplo. O que era seu continua aqui.').closest('[role="status"]')).not.toBeNull();
    expect(screen.getByText('Saldo atual')).toBeInTheDocument();
  });

  it('adiciona conta fixa e lista', async () => {
    render(<Ajustes />);
    const secao = screen.getByRole('region', { name: 'Contas fixas' });
    await userEvent.click(within(secao).getByRole('button', { name: 'Nova conta' }));
    await userEvent.type(within(secao).getByLabelText('Descrição'), 'Internet');
    await userEvent.type(within(secao).getByLabelText('Valor'), '99,90');
    await userEvent.type(within(secao).getByLabelText('Dia do vencimento'), '15');
    await userEvent.click(within(secao).getByRole('button', { name: 'Adicionar conta' }));
    const item = within(within(secao).getByRole('list')).getByRole('listitem');
    expect(item).toHaveTextContent('Internet');
    expect(item).toHaveTextContent('dia 15');
    expect(item).toHaveTextContent('R$ 99,90');
  });

  it('conta que já venceu este mês: "Já paguei este mês" registra o pagamento sem tirar do saldo', async () => {
    render(<Ajustes />);
    const secao = screen.getByRole('region', { name: 'Contas fixas' });
    await userEvent.click(within(secao).getByRole('button', { name: 'Nova conta' }));
    await userEvent.type(within(secao).getByLabelText('Dia do vencimento'), '15');
    expect(within(secao).queryByRole('checkbox', { name: 'Já paguei este mês' })).not.toBeInTheDocument();
    await userEvent.type(within(secao).getByLabelText('Descrição'), 'Aluguel');
    await userEvent.type(within(secao).getByLabelText('Valor'), '900,00');
    await userEvent.clear(within(secao).getByLabelText('Dia do vencimento'));
    await userEvent.type(within(secao).getByLabelText('Dia do vencimento'), '5');
    await userEvent.click(within(secao).getByRole('checkbox', { name: 'Já paguei este mês' }));
    await userEvent.click(within(secao).getByRole('button', { name: 'Adicionar conta' }));
    const { ajuste, contas, lancamentos } = useGrana.getState();
    expect(contasPendentes(contas, lancamentos, '2026-12-08')).toEqual([]);
    expect(saldoAtual(ajuste!, lancamentos, '2026-12-08')).toBe(300000);
    expect(lancamentos[0]).toMatchObject({ data: '2026-12-05', contaFixaId: contas[0].id });
  });

  it.each(['0', '32'])('dia do vencimento %s é inválido', async (dia) => {
    render(<Ajustes />);
    const secao = screen.getByRole('region', { name: 'Contas fixas' });
    await userEvent.click(within(secao).getByRole('button', { name: 'Nova conta' }));
    await userEvent.type(within(secao).getByLabelText('Descrição'), 'X');
    await userEvent.type(within(secao).getByLabelText('Valor'), '10');
    await userEvent.type(within(secao).getByLabelText('Dia do vencimento'), dia);
    await userEvent.click(within(secao).getByRole('button', { name: 'Adicionar conta' }));
    expect(within(secao).getByLabelText('Dia do vencimento')).toHaveAccessibleDescription('Escolha um dia entre 1 e 31');
    expect(useGrana.getState().contas).toEqual([]);
  });

  it('excluir conta, dentro da edição, oferece Desfazer', async () => {
    semear({ ajuste: AJUSTE, contas: [ALUGUEL] });
    render(<Ajustes />);
    await userEvent.click(screen.getByRole('button', { name: 'Editar Aluguel' }));
    await userEvent.click(screen.getByRole('button', { name: 'Excluir conta' }));
    expect(useGrana.getState().contas).toEqual([]);
    expect(screen.getByRole('status', { name: 'Aviso' })).toHaveTextContent('"Aluguel" excluída');
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(useGrana.getState().contas).toEqual([ALUGUEL]);
  });

  it('"Nova conta" abre no lugar com foco no primeiro campo; cancelar e salvar devolvem o foco ao botão', async () => {
    const { container } = render(<Ajustes />);
    const secao = within(screen.getByRole('region', { name: 'Contas fixas' }));
    const botao = () => secao.getByRole('button', { name: 'Nova conta' });
    expect(secao.queryByLabelText('Descrição')).not.toBeInTheDocument();

    await userEvent.click(botao());
    expect(secao.queryByRole('button', { name: 'Nova conta' })).not.toBeInTheDocument();
    expect(secao.getByLabelText('Descrição')).toHaveFocus();
    expect(await axe(container)).toHaveNoViolations();
    await userEvent.type(secao.getByLabelText('Descrição'), 'Água');
    await userEvent.click(secao.getByRole('button', { name: 'Cancelar' }));
    expect(botao()).toHaveFocus();
    expect(useGrana.getState().contas).toEqual([]);

    // Reaberto, começa vazio.
    await userEvent.click(botao());
    expect(secao.getByLabelText('Descrição')).toHaveValue('');
    await userEvent.type(secao.getByLabelText('Descrição'), 'Água');
    await userEvent.type(secao.getByLabelText('Valor'), '80');
    await userEvent.type(secao.getByLabelText('Dia do vencimento'), '12{Enter}');
    expect(secao.getByRole('listitem')).toHaveTextContent('Águadia 12R$ 80,00');
    expect(botao()).toHaveFocus();
  });

  it('conta com erro: o foco vai para o primeiro campo inválido e o formulário continua aberto', async () => {
    render(<Ajustes />);
    const secao = within(screen.getByRole('region', { name: 'Contas fixas' }));
    await userEvent.click(secao.getByRole('button', { name: 'Nova conta' }));
    await userEvent.type(secao.getByLabelText('Descrição'), 'Água');
    await userEvent.click(secao.getByRole('button', { name: 'Adicionar conta' }));
    expect(secao.getByLabelText('Valor')).toHaveFocus();
    expect(secao.getByLabelText('Valor')).toHaveAccessibleDescription('Digite um valor, por exemplo 12,50');
  });

  it('saldo negativo aparece com o sinal, sem cor de alerta, e é lido como negativo', () => {
    semear({ ajuste: { ...AJUSTE, valor: -8000 } });
    render(<Ajustes />);
    const valor = screen.getByText('R$ 80,00');
    expect(valor).toHaveTextContent('negativo de −R$ 80,00');
    expect(valor.className).not.toMatch(/apertado/);
  });
});

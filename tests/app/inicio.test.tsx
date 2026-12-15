import { act, screen, within } from '@testing-library/react';
import { renderNoApp as render } from '../helpers/render';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import Inicio from '@/app/page';
import { AvisoDemo } from '@/components/AvisoDemo';
import { useGrana } from '@/lib/dados/store';
import { AJUSTE, ALUGUEL, congelarHoje, gastos, semear } from '../helpers/dados';

beforeEach(congelarHoje);
afterEach(() => vi.useRealTimers());

describe('Início', () => {
  it('sem saldo: pede o saldo e mostra o R$ por dia', async () => {
    semear();
    render(<Inicio />);
    expect(screen.getByRole('heading', { level: 1, name: 'Quanto você tem hoje?' })).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Saldo atual'), '3.000,00');
    await userEvent.click(screen.getByRole('button', { name: 'Começar' }));
    expect(screen.getByText('Você pode gastar hoje 125 reais por dia')).toBeInTheDocument();
  });

  it('sem saldo: "ver com dados de exemplo" abre o demo no limite, com aviso para começar de verdade', async () => {
    semear();
    render(<><AvisoDemo /><Inicio /></>);
    expect(screen.queryByText('Você está vendo dados de exemplo')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ver com dados de exemplo' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Seu fôlego' })).toBeInTheDocument();
    expect(screen.getByText('No limite')).toBeInTheDocument();
    expect(screen.getByText('Você está vendo dados de exemplo')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Começar com meus dados' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Quanto você tem hoje?' })).toBeInTheDocument();
    expect(useGrana.getState().lancamentos).toEqual([]);
    expect(screen.queryByText('Você está vendo dados de exemplo')).not.toBeInTheDocument();
  });

  it('virada do dia com o app aberto: ao voltar para o app, o número é recalculado', () => {
    semear({ ajuste: AJUSTE });
    render(<Inicio />);
    expect(screen.getByText('Você pode gastar hoje 125 reais por dia')).toBeInTheDocument();
    act(() => {
      vi.setSystemTime(new Date('2026-12-09T07:00:00-03:00'));
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(screen.getByText('Você pode gastar hoje 130 reais e 43 centavos por dia')).toBeInTheDocument();
  });

  it('poucos dias de dados: aviso de estimativa lido junto com o estado', async () => {
    const ajusteHoje = { valor: 300000, definidoEm: '2026-12-08T09:00:00-03:00' };
    const lanche = { id: 'l1', tipo: 'gasto' as const, valor: 3000, data: '2026-12-08', descricao: 'Lanche', criadoEm: '2026-12-08T10:00:00-03:00' };
    semear({ ajuste: ajusteHoje, lancamentos: [lanche] });
    const { container } = render(<Inicio />);
    const aviso = screen.getByText('Estimativa com 1 dia de dados');
    // Mesmo parágrafo do selo: o leitor de tela lê "Folgado, Estimativa com 1 dia de dados".
    expect(aviso.closest('p')).toHaveTextContent(/^Folgado, Estimativa com 1 dia de dados$/);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('30 dias de dados: sem aviso de estimativa', () => {
    semear({ ajuste: AJUSTE, contas: [ALUGUEL], lancamentos: gastos(300000, 10) });
    render(<Inicio />);
    expect(screen.queryByText(/Estimativa com/)).not.toBeInTheDocument();
  });

  it('sem saldo: valor inválido não avança', async () => {
    semear();
    render(<Inicio />);
    await userEvent.type(screen.getByLabelText('Saldo atual'), 'abc');
    await userEvent.click(screen.getByRole('button', { name: 'Começar' }));
    expect(screen.getByLabelText('Saldo atual')).toHaveAccessibleDescription('Digite um valor, por exemplo 12,50');
    expect(screen.getByRole('heading', { level: 1, name: 'Quanto você tem hoje?' })).toBeInTheDocument();
  });

  it('apertado: número, régua, selo, frase, aviso e contas do mês', async () => {
    semear({ ajuste: AJUSTE, contas: [ALUGUEL], lancamentos: gastos(300000, 10) });
    const { container } = render(<Inicio />);
    expect(screen.getByText('Você passou da cota de hoje em 200 reais')).toBeInTheDocument(); // cota floor((210000 + 30000) / 24) = 100 reais; 300 já gastos hoje
    expect(screen.getByRole('meter', { name: 'Régua de fôlego' })).toBeInTheDocument();
    expect(screen.getByText('Apertado')).toBeInTheDocument();
    expect(screen.getByText('No ritmo atual, o dinheiro acaba 3 dias antes do fim do mês.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver onde ajustar' })).toHaveAttribute('href', '/lancamentos');
    expect(screen.getByRole('link', { name: 'Registrar gasto' })).toHaveAttribute('href', '/lancamentos');

    const contas = screen.getByRole('region', { name: 'Ainda vence este mês' });
    expect(within(contas).getByText('Aluguel')).toBeInTheDocument();
    expect(within(contas).getByText('R$ 900,00')).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('marcar conta como paga tira da lista sem mudar o disponível (o dinheiro já saiu do saldo)', async () => {
    semear({ ajuste: AJUSTE, contas: [ALUGUEL], lancamentos: gastos(300000, 10) });
    render(<Inicio />);
    await userEvent.click(screen.getByRole('button', { name: /Marcar como paga/ }));
    const contas = screen.getByRole('region', { name: 'Ainda vence este mês' });
    expect(within(contas).queryByText('Aluguel')).toBeNull();
    expect(within(contas).getByText('Tudo pago este mês. Nenhuma conta fixa vence até o fim do mês.')).toBeInTheDocument();
    expect(screen.getByText('Você passou da cota de hoje em 200 reais')).toBeInTheDocument(); // cota floor((210000 + 30000) / 24) = 100 reais; 300 já gastos hoje
  });

  it('sem histórico: convite em vez de estado', () => {
    semear({ ajuste: AJUSTE, contas: [ALUGUEL] });
    render(<Inicio />);
    expect(screen.getByText('Registre seus gastos por alguns dias para ver seu fôlego.')).toBeInTheDocument();
    expect(screen.queryByText('Apertado')).toBeNull();
  });

  it('contas maiores que o saldo: frase sem dias e estado apertado', () => {
    semear({ ajuste: { ...AJUSTE, valor: 80000 }, contas: [ALUGUEL] });
    render(<Inicio />);
    expect(screen.getByText('Faltam 100 reais para fechar o mês')).toBeInTheDocument();
    expect(screen.getByText('As contas do mês já passam do seu saldo.')).toBeInTheDocument();
    expect(screen.getByText('Apertado')).toBeInTheDocument();
  });

  it('registrar um gasto hoje reduz o que ainda dá para gastar hoje (cota do dia)', () => {
    semear({ ajuste: AJUSTE, contas: [ALUGUEL] });
    useGrana.getState().adicionarLancamento({ tipo: 'gasto', valor: 5000, data: '2026-12-08', descricao: 'Lanche' });
    render(<Inicio />);
    expect(
      screen.getByText('Ainda dá para gastar hoje 37 reais e 50 centavos, dos 87 reais e 50 centavos por dia'),
    ).toBeInTheDocument();
  });
});

describe('Início em tela larga (coluna da direita)', () => {
  const lanc = (i: number, data: string) => ({
    id: `r${i}`, tipo: 'gasto' as const, valor: 1000 + i, data, descricao: `Compra ${i}`, criadoEm: '2026-11-30T00:00:00-03:00',
  });

  it('mostra os 5 lançamentos mais recentes, do mais novo ao mais antigo', () => {
    const datas = ['2026-12-01', '2026-12-07', '2026-12-03', '2026-12-08', '2026-12-05', '2026-12-02', '2026-12-06'];
    semear({ ajuste: AJUSTE, lancamentos: datas.map((d, i) => lanc(i, d)) });
    render(<Inicio />);
    const ultimos = screen.getByRole('region', { name: 'Últimos lançamentos' });
    const itens = within(ultimos).getAllByRole('listitem');
    expect(itens).toHaveLength(5);
    expect(itens.map((li) => li.querySelector('span')?.textContent)).toEqual(['Compra 3', 'Compra 1', 'Compra 6', 'Compra 4', 'Compra 2']);
    expect(within(ultimos).getByRole('link', { name: 'Ver todos os lançamentos' })).toHaveAttribute('href', '/lancamentos');
  });

  it('"Últimos lançamentos" fica escondido abaixo de 1024px', () => {
    semear({ ajuste: AJUSTE, lancamentos: [lanc(0, '2026-12-08')] });
    render(<Inicio />);
    expect(screen.getByRole('region', { name: 'Últimos lançamentos' })).toHaveClass('hidden', 'lg:flex');
  });

  it('sem lançamentos: explica e oferece registrar o primeiro gasto', () => {
    semear({ ajuste: AJUSTE });
    render(<Inicio />);
    const ultimos = screen.getByRole('region', { name: 'Últimos lançamentos' });
    expect(within(ultimos).getByText('Nenhum lançamento ainda. Quando você registrar um gasto ou uma entrada, ele aparece aqui.')).toBeInTheDocument();
    expect(within(ultimos).getByRole('link', { name: 'Registrar o primeiro gasto' })).toHaveAttribute('href', '/lancamentos');
  });

  it('sem contas cadastradas: explica e oferece "Adicionar conta fixa"', () => {
    semear({ ajuste: AJUSTE, lancamentos: gastos(30000, 10) });
    render(<Inicio />);
    const contas = screen.getByRole('region', { name: 'Ainda vence este mês' });
    expect(within(contas).getByText(/Você ainda não tem contas fixas\./)).toBeInTheDocument();
    expect(within(contas).getByRole('link', { name: 'Adicionar conta fixa' })).toHaveAttribute('href', '/ajustes#secao-contas');
  });

  it('a coluna da direita não tem ação primária: a única é "Registrar gasto"', async () => {
    semear({ ajuste: AJUSTE, contas: [ALUGUEL], lancamentos: gastos(30000, 10) });
    const { container } = render(<Inicio />);
    const primarias = [...container.querySelectorAll('a, button')].filter((el) => el.className.includes('bg-acao'));
    expect(primarias.map((el) => el.textContent)).toEqual(['Registrar gasto']);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('ordem de leitura mantida: título, número, régua, selo, ação, contas, últimos lançamentos', () => {
    semear({ ajuste: AJUSTE, contas: [ALUGUEL], lancamentos: gastos(30000, 10) });
    const { container } = render(<Inicio />);
    const ordem = [
      screen.getByRole('heading', { level: 1, name: 'Seu fôlego' }),
      screen.getByText(/gastar hoje \d+ reais/),
      screen.getByRole('meter'),
      screen.getByText('Folgado'),
      screen.getByRole('link', { name: 'Registrar gasto' }),
      screen.getByRole('heading', { name: 'Ainda vence este mês' }),
      screen.getByRole('heading', { name: 'Últimos lançamentos' }),
    ];
    const todos = [...container.querySelectorAll('*')];
    const pos = ordem.map((el) => todos.indexOf(el));
    expect(pos).toEqual([...pos].sort((a, b) => a - b));
  });
});

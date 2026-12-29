import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Ajustes from '@/app/(app)/ajustes/page';
import Inicio from '@/app/(app)/page';
import { useGrana } from '@/lib/dados/store';
import { AJUSTE, congelarHoje, semear } from '../helpers/dados';
import { renderNoApp as render } from '../helpers/render';

beforeEach(congelarHoje);
afterEach(() => vi.useRealTimers());

const caixa = () => screen.getByRole('checkbox', { name: 'Estou no negativo' });
const CASOS: [string, boolean, number][] = [['0', false, 0], ['-50', false, -5000], ['-50', true, -5000], ['50', true, -5000]];
const TELAS = [
  { tela: 'primeira tela', Pagina: Inicio, ajuste: null, campo: 'Saldo atual', botao: 'Começar' },
  { tela: 'Ajustes', Pagina: Ajustes, ajuste: AJUSTE, campo: 'Novo saldo', botao: 'Atualizar saldo' },
];

for (const { tela, Pagina, ajuste, campo, botao } of TELAS)
  describe(`saldo zero ou negativo: ${tela}`, () => {
    it.each(CASOS)('%s com a caixa marcada: %s → %i centavos', async (texto, marcada, centavos) => {
      semear({ ajuste });
      const { container } = render(<Pagina />);
      await userEvent.type(screen.getByLabelText(campo), texto);
      if (marcada) await userEvent.click(caixa());
      expect(await axe(container)).toHaveNoViolations();
      await userEvent.click(screen.getByRole('button', { name: botao }));
      expect(useGrana.getState().ajuste?.valor).toBe(centavos);
    });

    it('ao sair do campo, o sinal digitado continua lá', async () => {
      semear({ ajuste });
      render(<Pagina />);
      await userEvent.type(screen.getByLabelText(campo), '-50');
      await userEvent.tab();
      expect(screen.getByLabelText(campo)).toHaveValue('-50,00');
    });

    it('campo vazio continua sendo erro, também com a caixa marcada', async () => {
      semear({ ajuste });
      render(<Pagina />);
      await userEvent.click(caixa());
      await userEvent.click(screen.getByRole('button', { name: botao }));
      expect(screen.getByLabelText(campo)).toHaveAccessibleDescription('Digite um valor, por exemplo 12,50');
      expect(useGrana.getState().ajuste).toEqual(ajuste);
    });
  });

it('sem contas nem metas, o aviso do apertado não manda olhar o que vence', () => {
  semear({ ajuste: { ...AJUSTE, valor: -5000 }, contas: [], metas: [] });
  render(<Inicio />);
  expect(screen.getByText('Dá para ajustar: olhe os gastos recentes.')).toBeInTheDocument();
});

it('Ajustes: depois de atualizar, a caixa volta desmarcada', async () => {
  semear({ ajuste: AJUSTE });
  render(<Ajustes />);
  await userEvent.type(screen.getByLabelText('Novo saldo'), '50');
  await userEvent.click(caixa());
  await userEvent.click(screen.getByRole('button', { name: 'Atualizar saldo' }));
  expect(caixa()).not.toBeChecked();
  expect(screen.getByText('R$ 50,00')).toHaveTextContent('negativo de −R$ 50,00');
});

it('conta fixa e meta continuam recusando zero e negativo', async () => {
  semear({ ajuste: AJUSTE });
  render(<Ajustes />);
  for (const [regiao, abrir, rotulo, salvar] of [['Contas fixas', 'Nova conta', 'Valor', 'Adicionar conta'], ['Metas de economia', 'Nova meta', 'Quanto guardar por mês', 'Salvar meta']]) {
    const secao = within(screen.getByRole('region', { name: regiao }));
    await userEvent.click(secao.getByRole('button', { name: abrir }));
    for (const valor of ['0', '-5']) {
      await userEvent.clear(secao.getByLabelText(rotulo));
      await userEvent.type(secao.getByLabelText(rotulo), valor);
      await userEvent.click(secao.getByRole('button', { name: salvar }));
      expect(secao.getByLabelText(rotulo)).toHaveAccessibleDescription('Digite um valor, por exemplo 12,50');
    }
  }
});

describe('a frase do Início não culpa contas que não existem', () => {
  const LUZ = { id: 'luz', descricao: 'Luz', valor: 5000, diaVencimento: 28, desde: '2026-12' };
  it.each([
    ['zero, sem contas', 0, [], 'Seu saldo está em zero. Quando entrar dinheiro, registre em Lançamentos e o número muda.'],
    ['negativo, sem contas', -5000, [], 'Seu saldo está no negativo. Quando entrar dinheiro, registre em Lançamentos e o número muda.'],
    ['contas iguais ao saldo', 5000, [LUZ], 'As contas do mês levam todo o seu saldo.'],
    ['negativo, com contas', -5000, [LUZ], 'As contas do mês já passam do seu saldo.'],
  ])('%s', (_nome, valor, contas, frase) => {
    semear({ ajuste: { ...AJUSTE, valor }, contas });
    render(<Inicio />);
    expect(screen.getByText(frase)).toBeInTheDocument();
  });

  it.each([
    [0, 'Seu saldo está em zero. Guardar R$ 80,00 agora deixa faltando R$ 80,00 para fechar o mês.'],
    [-5000, 'Seu saldo está negativo em R$ 50,00. Guardar R$ 80,00 agora aumenta o que falta para R$ 130,00.'],
  ])('nem o aviso de guardar para uma meta, com saldo %i', async (valor, aviso) => {
    semear({ ajuste: { ...AJUSTE, valor }, metas: [{ id: 'v', nome: 'Viagem', valorMensal: 8000 }] });
    render(<Inicio />);
    await userEvent.click(screen.getByRole('button', { name: /^Marcar como guardado/ }));
    expect(screen.getByText(aviso)).toBeInTheDocument();
  });
});

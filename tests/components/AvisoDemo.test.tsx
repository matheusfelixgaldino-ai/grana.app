import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderNoApp as render } from '../helpers/render';
import { AvisoDemo } from '@/components/AvisoDemo';
import { useGrana } from '@/lib/dados/store';
import { congelarHoje } from '../helpers/dados';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

/** Como no layout do app: a faixa fica dentro de #conteudo, que recebe o foco ao sair do exemplo. */
const renderFaixa = () => render(<div id="conteudo" tabIndex={-1}><AvisoDemo /></div>);

beforeEach(() => {
  congelarHoje();
  useGrana.getState().apagarTudo();
  useGrana.getState().carregarDemo();
  push.mockClear();
});
afterEach(() => vi.useRealTimers());

const comecar = () => screen.getByRole('button', { name: 'Começar com meus dados' });
const lancarPao = () =>
  useGrana.getState().adicionarLancamento({ tipo: 'gasto', valor: 1500, data: '2026-12-08', descricao: 'Pão' });

describe('AvisoDemo: sair do exemplo (issue #3)', () => {
  it('sem nada da pessoa, sai direto: apaga o exemplo', async () => {
    renderFaixa();
    await userEvent.click(screen.getByRole('button', { name: 'Começar com meus dados' }));
    expect(useGrana.getState()).toMatchObject({ demo: false, lancamentos: [], ajuste: null });
    expect(screen.queryByLabelText('Modo demonstração')).not.toBeInTheDocument();
    // Botão, não link: Ctrl+clique não abre outra aba enquanto apaga os dados nesta.
    expect(push).toHaveBeenCalledWith('/');
    expect(document.getElementById('conteudo')).toHaveFocus();
  });

  it('com algo da pessoa, avisa na própria faixa, diz o que é dela e leva o foco ao aviso', async () => {
    lancarPao();
    useGrana.getState().adicionarMeta({ nome: 'Viagem', valorMensal: 10000 });
    const { container } = renderFaixa();
    await userEvent.click(comecar());
    const aviso = screen.getByText('O que é seu neste exemplo: 1 lançamento e 1 meta.');
    expect(aviso).toHaveFocus();
    expect(screen.getByText('Leve isso para os seus dados ou comece do zero. O que é do exemplo sai nos dois casos.')).toBeInTheDocument();
    expect(useGrana.getState().demo).toBe(true);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('"Levar o que é meu" fica só com o que é da pessoa, sem o saldo do exemplo', async () => {
    lancarPao();
    renderFaixa();
    await userEvent.click(comecar());
    await userEvent.click(screen.getByRole('button', { name: 'Levar o que é meu' }));
    const s = useGrana.getState();
    expect(s).toMatchObject({ demo: false, ajuste: null, contas: [] });
    expect(s.lancamentos.map((l) => l.descricao)).toEqual(['Pão']);
    expect(push).toHaveBeenCalledWith('/');
    expect(document.getElementById('conteudo')).toHaveFocus();
  });

  it('se o que era da pessoa sai com a pergunta aberta, a pergunta fecha e não volta sozinha depois', async () => {
    lancarPao();
    renderFaixa();
    await userEvent.click(comecar());
    const pao = useGrana.getState().lancamentos.find((l) => l.descricao === 'Pão')!;
    act(() => useGrana.getState().removerLancamento(pao.id));
    expect(screen.queryByText(/O que é seu neste exemplo/)).not.toBeInTheDocument();
    act(() => lancarPao());
    expect(screen.queryByText(/O que é seu neste exemplo/)).not.toBeInTheDocument();
    expect(comecar()).toBeInTheDocument();
  });

  it('"Começar do zero" apaga tudo', async () => {
    lancarPao();
    renderFaixa();
    await userEvent.click(comecar());
    await userEvent.click(screen.getByRole('button', { name: 'Começar do zero' }));
    expect(useGrana.getState()).toMatchObject({ demo: false, lancamentos: [] });
  });

  it('"Continuar no exemplo" fecha o aviso sem mudar nada e devolve o foco', async () => {
    lancarPao();
    renderFaixa();
    await userEvent.click(comecar());
    await userEvent.click(screen.getByRole('button', { name: 'Continuar no exemplo' }));
    expect(screen.queryByText(/O que é seu neste exemplo/)).not.toBeInTheDocument();
    expect(comecar()).toHaveFocus();
    expect(useGrana.getState().demo).toBe(true);
  });
});

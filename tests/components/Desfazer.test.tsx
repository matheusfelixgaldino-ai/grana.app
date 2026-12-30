import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DesfazerProvider, DURACAO_DESFAZER_MS, useDesfazer } from '@/components/Desfazer';
import { useGrana } from '@/lib/dados/store';

/** Um botão por ação, para oferecer o Desfazer como as telas oferecem. */
function Acoes({ acoes }: { acoes: { rotulo: string; mensagem: string; desfazer: () => void; remocao?: boolean }[] }) {
  const oferecer = useDesfazer();
  return (
    <>
      {acoes.map((a) => (
        <button key={a.rotulo} type="button" onClick={() => oferecer(a.mensagem, a.desfazer, a.remocao ? 'remocao' : undefined)}>
          {a.rotulo}
        </button>
      ))}
    </>
  );
}

const aviso = () => screen.getByRole('status', { name: 'Aviso' });

describe('Desfazer: ações seguidas viram um aviso só (issue #18)', () => {
  it('só remoções: "2 itens removidos", e o Desfazer devolve as duas', async () => {
    const [a, b] = [vi.fn(), vi.fn()];
    render(
      <DesfazerProvider>
        <Acoes acoes={[{ rotulo: 'A', mensagem: '"Café" removido', desfazer: a, remocao: true }, { rotulo: 'B', mensagem: '"Ônibus" removido', desfazer: b, remocao: true }]} />
      </DesfazerProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'A' }));
    await userEvent.click(screen.getByRole('button', { name: 'B' }));
    expect(aviso()).toHaveTextContent('2 itens removidos');
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(a).toHaveBeenCalledOnce();
    expect(b).toHaveBeenCalledOnce();
  });

  it('remoção e outra ação: texto neutro, que diz que o Desfazer volta as duas', async () => {
    const [a, b] = [vi.fn(), vi.fn()];
    render(
      <DesfazerProvider>
        <Acoes acoes={[{ rotulo: 'A', mensagem: '"Café" removido', desfazer: a, remocao: true }, { rotulo: 'B', mensagem: 'Viagem fica para o mês que vem.', desfazer: b }]} />
      </DesfazerProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'A' }));
    await userEvent.click(screen.getByRole('button', { name: 'B' }));
    expect(aviso()).toHaveTextContent('2 alterações. Desfazer volta as duas.');
    expect(aviso()).not.toHaveTextContent(/removid/);
    expect(screen.getAllByRole('button', { name: 'Desfazer' })).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(a).toHaveBeenCalledOnce();
    expect(b).toHaveBeenCalledOnce();
  });

  it('três ações sem remoção: "3 alterações. Desfazer volta todas."', async () => {
    render(
      <DesfazerProvider>
        <Acoes acoes={['A', 'B', 'C'].map((r) => ({ rotulo: r, mensagem: `${r} fica para o mês que vem.`, desfazer: vi.fn() }))} />
      </DesfazerProvider>,
    );
    for (const r of ['A', 'B', 'C']) await userEvent.click(screen.getByRole('button', { name: r }));
    expect(aviso()).toHaveTextContent('3 alterações. Desfazer volta todas.');
  });

  it('uma ação só: a mensagem dela, como antes', async () => {
    render(
      <DesfazerProvider>
        <Acoes acoes={[{ rotulo: 'A', mensagem: 'Comida ficou sem orçamento.', desfazer: vi.fn() }]} />
      </DesfazerProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'A' }));
    expect(aviso()).toHaveTextContent('Comida ficou sem orçamento.');
  });
});

describe('Desfazer ao sair do exemplo (issue #3)', () => {
  it.each([true, false])('sair do exemplo (levar = %s) fecha o aviso: o Desfazer não traz nada do exemplo para os dados reais', async (levar) => {
    useGrana.getState().apagarTudo();
    useGrana.getState().carregarDemo();
    const desfazer = vi.fn();
    render(
      <DesfazerProvider>
        <Acoes acoes={[{ rotulo: 'A', mensagem: '"Ônibus" removido', desfazer, remocao: true }]} />
      </DesfazerProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'A' }));
    expect(screen.getByRole('button', { name: 'Desfazer' })).toBeInTheDocument();
    act(() => useGrana.getState().sairDoExemplo(levar));
    expect(screen.queryByRole('button', { name: 'Desfazer' })).not.toBeInTheDocument();
    expect(desfazer).not.toHaveBeenCalled();
  });

  it('fora do exemplo, mudar os dados não fecha o aviso', async () => {
    useGrana.getState().apagarTudo();
    render(
      <DesfazerProvider>
        <Acoes acoes={[{ rotulo: 'A', mensagem: 'Feito', desfazer: vi.fn() }]} />
      </DesfazerProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'A' }));
    act(() => useGrana.getState().definirSaldo(1000));
    expect(screen.getByRole('button', { name: 'Desfazer' })).toBeInTheDocument();
  });
});

it('cada Tab renova o prazo: quem vai pelo teclado até "Desfazer" não perde o aviso no caminho', () => {
  vi.useFakeTimers();
  try {
    function Pagar() {
      const oferecer = useDesfazer();
      return <button onClick={() => oferecer('Conta paga', () => {}, 'outra', true)}>Pagar</button>;
    }
    render(<DesfazerProvider><Pagar /></DesfazerProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Pagar' }));
    const passar = (ms: number) => act(() => vi.advanceTimersByTime(ms));
    for (let i = 0; i < 3; i++) {
      passar(DURACAO_DESFAZER_MS - 1000);
      fireEvent.keyDown(document.body, { key: 'Tab' });
    }
    expect(screen.getByText('Conta paga')).toBeInTheDocument();
    // Parou de andar: o prazo de sempre.
    passar(DURACAO_DESFAZER_MS);
    expect(screen.queryByText('Conta paga')).toBeNull();
  } finally {
    vi.useRealTimers();
  }
});

import { act, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AbrirExemplo } from '@/components/AbrirExemplo';
import { useGrana } from '@/lib/dados/store';

/** Controla a hidratação do persist: começa hidratado; um teste simula a montagem antes da leitura. */
const hidratacao = vi.hoisted(() => ({ pronto: true }));
vi.mock('@/lib/dados/useHidratado', () => ({ useHidratado: () => hidratacao.pronto }));

describe('AbrirExemplo', () => {
  beforeEach(() => {
    hidratacao.pronto = true;
    useGrana.getState().apagarTudo();
  });

  it('com ?exemplo e sem dados, carrega o demo e tira o parâmetro da URL', async () => {
    window.history.replaceState(null, '', '/?exemplo');
    await act(async () => { render(<AbrirExemplo />); });
    expect(useGrana.getState().demo).toBe(true);
    expect(useGrana.getState().ajuste).not.toBeNull();
    expect(window.location.search).toBe('');
  });

  it('com saldo da pessoa, não troca nada', async () => {
    useGrana.getState().definirSaldo(12_345);
    window.history.replaceState(null, '', '/?exemplo');
    await act(async () => { render(<AbrirExemplo />); });
    expect(useGrana.getState().demo).toBe(false);
    expect(useGrana.getState().ajuste?.valor).toBe(12_345);
    expect(window.location.search).toBe('');
  });

  it('com só um gasto registrado e sem saldo, não troca nada', async () => {
    useGrana.getState().adicionarLancamento({ tipo: 'gasto', valor: 1_500, data: '2026-12-01', descricao: 'Pão' });
    window.history.replaceState(null, '', '/?exemplo');
    await act(async () => { render(<AbrirExemplo />); });
    expect(useGrana.getState().demo).toBe(false);
    expect(useGrana.getState().lancamentos.map((l) => l.descricao)).toEqual(['Pão']);
    expect(window.location.search).toBe('');
  });

  it('com o exemplo já aberto, só abre o app: não recarrega nem apaga o que a pessoa lançou nele', async () => {
    useGrana.getState().carregarDemo();
    useGrana.getState().adicionarLancamento({ tipo: 'gasto', valor: 1_500, data: '2026-12-01', descricao: 'Pão' });
    const antes = useGrana.getState().lancamentos;
    window.history.replaceState(null, '', '/?exemplo');
    await act(async () => { render(<AbrirExemplo />); });
    expect(useGrana.getState().demo).toBe(true);
    expect(useGrana.getState().lancamentos).toBe(antes);
    expect(window.location.search).toBe('');
  });

  it('montado antes de ler o armazenamento, espera a leitura para decidir', async () => {
    hidratacao.pronto = false;
    window.history.replaceState(null, '', '/?exemplo');
    const { rerender } = render(<AbrirExemplo />);
    expect(useGrana.getState().demo).toBe(false);
    expect(window.location.search).toBe('?exemplo');
    // A leitura termina e traz um gasto da pessoa: o exemplo não pode apagá-lo.
    useGrana.getState().adicionarLancamento({ tipo: 'gasto', valor: 1_500, data: '2026-12-01', descricao: 'Pão' });
    hidratacao.pronto = true;
    await act(async () => { rerender(<AbrirExemplo />); });
    expect(useGrana.getState().demo).toBe(false);
    expect(useGrana.getState().lancamentos).toHaveLength(1);
    expect(window.location.search).toBe('');
  });
});

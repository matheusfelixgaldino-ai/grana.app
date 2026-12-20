import { act, render } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { AbrirExemplo } from '@/components/AbrirExemplo';
import { useGrana } from '@/lib/dados/store';

describe('AbrirExemplo', () => {
  beforeEach(() => {
    useGrana.getState().apagarTudo();
  });

  it('com ?exemplo e sem dados, carrega o demo e tira o parâmetro da URL', async () => {
    window.history.replaceState(null, '', '/?exemplo');
    await act(async () => { render(<AbrirExemplo />); });
    expect(useGrana.getState().demo).toBe(true);
    expect(useGrana.getState().ajuste).not.toBeNull();
    expect(window.location.search).toBe('');
  });

  it('com dados da pessoa, não troca nada', async () => {
    useGrana.getState().definirSaldo(12_345);
    window.history.replaceState(null, '', '/?exemplo');
    await act(async () => { render(<AbrirExemplo />); });
    expect(useGrana.getState().demo).toBe(false);
    expect(useGrana.getState().ajuste?.valor).toBe(12_345);
    expect(window.location.search).toBe('');
  });
});

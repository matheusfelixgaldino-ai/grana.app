import { screen } from '@testing-library/react';
import { renderNoApp as render } from '../helpers/render';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Inicio from '@/app/(app)/page';
import { congelarHoje, gastos, semear } from '../helpers/dados';

beforeEach(congelarHoje);
afterEach(() => vi.useRealTimers());

/** "Ver com dados de exemplo" troca tudo pelo demo: só aparece para quem ainda não tem dados. */
describe('primeira tela: dados de exemplo', () => {
  it('sem nenhum dado, oferece os dados de exemplo e o link para /sobre', () => {
    semear();
    render(<Inicio />);
    expect(screen.getByRole('button', { name: 'Ver com dados de exemplo' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'O que é o grana.app?' })).toHaveAttribute('href', '/sobre');
  });

  it('com gastos registrados mas sem saldo, não oferece trocar pelos dados de exemplo', () => {
    semear({ lancamentos: gastos(5_000, 2) });
    render(<Inicio />);
    expect(screen.getByRole('heading', { level: 1, name: 'Quanto você tem hoje?' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ver com dados de exemplo' })).not.toBeInTheDocument();
    expect(screen.queryByText('Quer ver como funciona antes?')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'O que é o grana.app?' })).toHaveAttribute('href', '/sobre');
  });
});

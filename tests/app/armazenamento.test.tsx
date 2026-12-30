import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, describe, expect, it } from 'vitest';
import { PortaoDados } from '@/components/PortaoDados';
import { useGrana } from '@/lib/dados/store';

const TITULO = 'Não conseguimos acessar seus dados neste navegador';

afterEach(async () => {
  localStorage.clear();
  await act(() => useGrana.persist.rehydrate());
});

describe('PortaoDados', () => {
  it('dados lidos: mostra o app', async () => {
    await act(() => useGrana.persist.rehydrate());
    render(<PortaoDados><p>conteúdo do app</p></PortaoDados>);
    expect(screen.getByText('conteúdo do app')).toBeInTheDocument();
  });

  it('dados ilegíveis: explica, foca o título e oferece tentar de novo e apagar com confirmação', async () => {
    localStorage.setItem('grana:v1', '{isto não é json');
    await act(() => useGrana.persist.rehydrate());
    const { container } = render(<PortaoDados><p>conteúdo do app</p></PortaoDados>);

    expect(screen.queryByText('conteúdo do app')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: TITULO })).toHaveFocus();
    expect(screen.getByText(/estão corrompidos/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();

    await userEvent.click(screen.getByRole('button', { name: 'Apagar dados deste navegador' }));
    expect(screen.getByText('Isso apaga os dados ilegíveis deste navegador. Não dá para desfazer.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Apagar e começar do zero' }));

    expect(await screen.findByText('conteúdo do app')).toBeInTheDocument();
    expect(localStorage.getItem('grana:v1') ?? '').not.toContain('isto não é json');
  });

  it('dados ilegíveis: "Manter" desiste de apagar', async () => {
    localStorage.setItem('grana:v1', '{isto não é json');
    await act(() => useGrana.persist.rehydrate());
    render(<PortaoDados><p>conteúdo do app</p></PortaoDados>);
    await userEvent.click(screen.getByRole('button', { name: 'Apagar dados deste navegador' }));
    await userEvent.click(screen.getByRole('button', { name: 'Manter' }));
    expect(screen.getByRole('button', { name: 'Apagar dados deste navegador' })).toBeInTheDocument();
    expect(localStorage.getItem('grana:v1')).toBe('{isto não é json');
  });

  it('armazenamento bloqueado: explica como liberar, sem opção de apagar', async () => {
    const persist = useGrana.persist;
    Object.defineProperty(useGrana, 'persist', { value: undefined, configurable: true, writable: true });
    try {
      const { container } = render(<PortaoDados><p>conteúdo do app</p></PortaoDados>);
      expect(screen.getByRole('heading', { level: 1, name: TITULO })).toBeInTheDocument();
      expect(screen.getByText(/aba anônima/)).toBeInTheDocument();
      expect(screen.getByText(/permita que este site salve dados/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Apagar dados deste navegador' })).not.toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
    } finally {
      Object.defineProperty(useGrana, 'persist', { value: persist, configurable: true, writable: true });
    }
  });
});

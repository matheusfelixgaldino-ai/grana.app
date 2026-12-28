import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { it, expect, vi } from 'vitest';

vi.mock('next/navigation', () => ({ usePathname: () => '/lancamentos' }));

import { NavBar } from '@/components/NavBar';

it('3 destinos e o ativo com aria-current', async () => {
  const { container } = render(<NavBar />);
  const nav = screen.getByRole('navigation', { name: 'Principal' });
  expect(nav).toBeInTheDocument();
  expect(screen.getAllByRole('link')).toHaveLength(3);
  expect(screen.getByRole('link', { name: 'Lançamentos' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('link', { name: 'Início' })).not.toHaveAttribute('aria-current');
  expect(screen.getByRole('link', { name: 'Ajustes' })).toHaveAttribute('href', '/ajustes');
  expect(await axe(container)).toHaveNoViolations();
});

it('destinos na ordem Início, Lançamentos, Ajustes', () => {
  render(<NavBar />);
  expect(screen.getAllByRole('link').map((l) => l.textContent)).toEqual(['Início', 'Lançamentos', 'Ajustes']);
});

it('marca "grana" e botões de tema em todas as larguras, depois da navegação no Tab', () => {
  render(<NavBar />);
  expect(screen.getByText('grana')).not.toHaveClass('hidden');
  const tema = screen.getByRole('group', { name: 'Tema' });
  expect(screen.getByRole('navigation').compareDocumentPosition(tema) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

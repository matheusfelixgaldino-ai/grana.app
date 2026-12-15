import { render, screen } from '@testing-library/react';
import { it, expect } from 'vitest';
import { PularParaConteudo } from '@/components/PularParaConteudo';

it('link de pular aponta para #conteudo e só aparece com foco', () => {
  render(<PularParaConteudo />);
  const link = screen.getByRole('link', { name: 'Pular para o conteúdo' });
  expect(link).toHaveAttribute('href', '#conteudo');
  expect(link).toHaveClass('sr-only', 'focus:not-sr-only');
});

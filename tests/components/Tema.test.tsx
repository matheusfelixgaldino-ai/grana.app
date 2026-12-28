import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, expect, it } from 'vitest';
import { BotaoTema } from '@/components/BotaoTema';
import { SecaoTema } from '@/components/SecaoTema';

afterEach(() => document.documentElement.removeAttribute('data-tema'));

it('cabeçalho e Ajustes mostram sempre a mesma escolha', async () => {
  const { container } = render(<><BotaoTema /><SecaoTema /></>);
  const [claro, escuro] = ['Tema claro', 'Tema escuro'].map((name) => screen.getByRole('button', { name }));
  const opcao = (name: string) => screen.getByRole('radio', { name });
  expect(screen.getByRole('radiogroup', { name: 'Tema' })).toBeInTheDocument();
  expect(opcao('Igual ao aparelho')).toBeChecked();
  expect(claro).toHaveAttribute('aria-pressed', 'true');

  await userEvent.click(escuro);
  expect(opcao('Escuro')).toBeChecked();
  expect(escuro).toHaveAttribute('aria-pressed', 'true');
  expect(claro).toHaveAttribute('aria-pressed', 'false');

  await userEvent.click(opcao('Claro'));
  expect(claro).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(opcao('Igual ao aparelho'));
  expect(document.documentElement).not.toHaveAttribute('data-tema');
  expect(await axe(container)).toHaveNoViolations();
});

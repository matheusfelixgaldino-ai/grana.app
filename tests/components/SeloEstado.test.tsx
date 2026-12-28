import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { it, expect } from 'vitest';
import { SeloEstado } from '@/components/SeloEstado';

it.each([
  ['folgado', 'Folgado'],
  ['no-limite', 'No limite'],
  ['apertado', 'Apertado'],
] as const)('%s mostra ícone decorativo e rótulo "%s"', async (estado, rotulo) => {
  const { container } = render(<SeloEstado estado={estado} />);
  expect(screen.getByText(rotulo)).toBeInTheDocument();
  expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  expect(await axe(container)).toHaveNoViolations();
});

it('no cartão principal: ícone, rótulo e cor, sem a pílula de fundo', () => {
  const { container } = render(<SeloEstado estado="folgado" noBloco />);
  expect(screen.getByText('Folgado')).toHaveClass('text-bloco-folgado');
  expect(screen.getByText('Folgado').className).not.toContain('bg-');
  expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
});

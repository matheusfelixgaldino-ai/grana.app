import { render } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { it, expect } from 'vitest';
import { IconeCategoria } from '@/components/IconeCategoria';
import { CATEGORIAS_INICIAIS } from '@/lib/categorias/catalogo';

const transporte = CATEGORIAS_INICIAIS.find((c) => c.id === 'transporte')!;

it('é decorativo: o svg fica escondido do leitor de tela', () => {
  const { container } = render(<IconeCategoria categoria={transporte} />);
  expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
});

it('md mede 40px e sm 32px', () => {
  const { container, rerender } = render(<IconeCategoria categoria={transporte} />);
  expect(container.firstElementChild).toHaveClass('size-10');
  rerender(<IconeCategoria categoria={transporte} tamanho="sm" />);
  expect(container.firstElementChild).toHaveClass('size-8');
});

it('pinta o fundo e o ícone com o tom da categoria', () => {
  const { container } = render(<IconeCategoria categoria={transporte} />);
  expect(container.firstElementChild).toHaveClass('bg-cat-azul-tint', 'text-cat-azul-ink');
});

it('acompanhado do nome, não tem violações de acessibilidade', async () => {
  const { container } = render(
    <p>
      <IconeCategoria categoria={transporte} /> Transporte
    </p>,
  );
  expect(await axe(container)).toHaveNoViolations();
});

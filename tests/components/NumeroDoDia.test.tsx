import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { it, expect } from 'vitest';
import { NumeroDoDia } from '@/components/NumeroDoDia';
import { resumo } from '../helpers/resumo';

it('mostra o R$ por dia com frase completa para leitor de tela', async () => {
  const { container } = render(<NumeroDoDia resumo={resumo()} />);
  expect(screen.getByText('Você pode gastar hoje 87 reais e 50 centavos por dia')).toBeInTheDocument();
  const valor = screen.getByTestId('numero-valor');
  expect(valor).toHaveTextContent('R$87,50');
  expect(valor.closest('[aria-hidden="true"]')).not.toBeNull();
  expect(screen.getByText('/dia')).toBeInTheDocument();
  expect(await axe(container)).toHaveNoViolations();
});

it('separa milhar no número grande', () => {
  render(<NumeroDoDia resumo={resumo({ disponivel: 2962944, reaisPorDia: 123456 })} />);
  expect(screen.getByTestId('numero-valor')).toHaveTextContent('R$1.234,56');
});

it('disponível negativo: mostra o total que falta, em coral, com −', async () => {
  const { container } = render(<NumeroDoDia resumo={resumo({ disponivel: -10000, reaisPorDia: -417 })} />);
  expect(screen.getByText('Faltam 100 reais para fechar o mês')).toBeInTheDocument();
  const valor = screen.getByTestId('numero-valor');
  expect(valor.textContent?.startsWith('−')).toBe(true);
  expect(valor).toHaveTextContent('−R$100,00');
  expect(valor).toHaveClass('text-apertado-ink');
  expect(screen.queryByText('/dia')).toBeNull();
  expect(await axe(container)).toHaveNoViolations();
});

it('disponível zero: o dinheiro do mês acabou', () => {
  const { container } = render(<NumeroDoDia resumo={resumo({ disponivel: 0, reaisPorDia: 0 })} />);
  expect(container.querySelector('.sr-only')).toHaveTextContent('Seu dinheiro do mês acabou');
  expect(screen.getByTestId('numero-valor')).toHaveClass('text-apertado-ink');
});

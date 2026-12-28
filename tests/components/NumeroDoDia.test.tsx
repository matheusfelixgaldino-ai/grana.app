import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { describe, it, expect } from 'vitest';
import { larguraEmEm, NumeroDoDia } from '@/components/NumeroDoDia';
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
  render(<NumeroDoDia resumo={resumo({ disponivel: 2962944, cotaDoDia: 123456, restanteHoje: 123456 })} />);
  expect(screen.getByTestId('numero-valor')).toHaveTextContent('R$1.234,56');
});

it('disponível negativo: mostra o total que falta, em coral, com −', async () => {
  const { container } = render(<NumeroDoDia resumo={resumo({ disponivel: -10000, cotaDoDia: -417, restanteHoje: -417 })} />);
  expect(screen.getByText('Faltam 100 reais para fechar o mês')).toBeInTheDocument();
  const valor = screen.getByTestId('numero-valor');
  expect(valor.textContent?.startsWith('−')).toBe(true);
  expect(valor).toHaveTextContent('−R$100,00');
  expect(valor).toHaveClass('text-apertado-ink');
  expect(screen.queryByText('/dia')).toBeNull();
  expect(await axe(container)).toHaveNoViolations();
});

it('disponível zero: o dinheiro do mês acabou', () => {
  const { container } = render(<NumeroDoDia resumo={resumo({ disponivel: 0, cotaDoDia: 0, restanteHoje: 0 })} />);
  expect(container.querySelector('.sr-only')).toHaveTextContent('Seu dinheiro do mês acabou');
  expect(screen.getByTestId('numero-valor')).toHaveClass('text-apertado-ink');
});

it('metas levam o que sobra do mês: R$ 0,00 sem coral, porque meta não é dívida', () => {
  const { container } = render(
    <NumeroDoDia resumo={resumo({ saldo: 20000, contasPendentes: 5000, metasPendentes: 30000, disponivel: 0, cotaDoDia: 0, restanteHoje: 0 })} />,
  );
  expect(container.querySelector('.sr-only')).toHaveTextContent('Depois das metas, sobra para hoje 0 reais');
  expect(screen.getByTestId('numero-valor')).toHaveTextContent('R$0,00');
  expect(screen.getByTestId('numero-valor')).not.toHaveClass('text-apertado-ink');
});

it('cota que arredonda para zero, sem gasto hoje: mostra o que sobra, sem dizer que acabou (issue #4)', async () => {
  // R$ 0,20 para 23 dias: a cota é menos de 1 centavo por dia.
  const { container } = render(<NumeroDoDia resumo={resumo({ disponivel: 20, cotaDoDia: 0, restanteHoje: 0, gastoHoje: 0, diasRestantes: 23 })} />);
  expect(container.querySelector('.sr-only')).toHaveTextContent('Sobra até o fim do mês 20 centavos, menos de 1 centavo por dia');
  expect(screen.getByTestId('numero-valor')).toHaveTextContent('R$0,20');
  expect(screen.getByText('menos de R$ 0,01 por dia')).toBeInTheDocument();
  expect(screen.getByTestId('numero-valor')).not.toHaveClass('text-apertado-ink');
  expect(container).not.toHaveTextContent(/usou a cota|acabou/);
  expect(screen.queryByText('/dia')).toBeNull();
  expect(await axe(container)).toHaveNoViolations();
});

it('cota zero com gasto hoje continua "Você já usou a cota de hoje"', () => {
  const { container } = render(<NumeroDoDia resumo={resumo({ disponivel: 500, cotaDoDia: 21, restanteHoje: 0, gastoHoje: 21 })} />);
  expect(container.querySelector('.sr-only')).toHaveTextContent('Você já usou a cota de hoje');
});

it('com gasto hoje: mostra o que resta e de qual R$ por dia ele sai, sem /dia', () => {
  render(<NumeroDoDia resumo={resumo({ gastoHoje: 5000, restanteHoje: 3750 })} />);
  expect(
    screen.getByText('Ainda dá para gastar hoje 37 reais e 50 centavos, dos 87 reais e 50 centavos por dia'),
  ).toBeInTheDocument();
  expect(screen.getByText('dos R$ 87,50 por dia')).toBeInTheDocument();
  expect(screen.getByTestId('numero-valor')).toHaveTextContent('R$37,50');
  expect(screen.getByTestId('numero-valor')).toHaveClass('text-numero');
  expect(screen.queryByText('/dia')).toBeNull();
});

it('cota de hoje usada: zero em coral', () => {
  const { container } = render(<NumeroDoDia resumo={resumo({ gastoHoje: 8750, restanteHoje: 0 })} />);
  expect(container.querySelector('.sr-only')).toHaveTextContent('Você já usou a cota de hoje');
  expect(screen.getByTestId('numero-valor')).toHaveTextContent('R$0,00');
  expect(screen.getByTestId('numero-valor')).toHaveClass('text-apertado-ink');
});

it('passou da cota de hoje: quanto passou, com −, em coral', () => {
  render(<NumeroDoDia resumo={resumo({ gastoHoje: 10000, restanteHoje: -1250 })} />);
  expect(screen.getByText('Você passou da cota de hoje em 12 reais e 50 centavos')).toBeInTheDocument();
  expect(screen.getByTestId('numero-valor')).toHaveTextContent('−R$12,50');
  expect(screen.getByTestId('numero-valor')).toHaveClass('text-apertado-ink');
});

describe('no cartão principal (noBloco)', () => {
  const valor = () => screen.getByTestId('numero-valor');

  it('positivo na cor do número do bloco, com a mesma frase para leitor de tela', async () => {
    const { container } = render(<NumeroDoDia resumo={resumo()} noBloco />);
    expect(screen.getByText('Você pode gastar hoje 87 reais e 50 centavos por dia')).toBeInTheDocument();
    expect(valor()).toHaveTextContent('R$87,50');
    expect(valor()).toHaveClass('text-bloco-numero');
    expect(screen.getByText('/dia')).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it.each([
    ['negativo', { gastoHoje: 10000, restanteHoje: -1250 }, '−R$12,50'],
    ['cota usada', { gastoHoje: 8750, restanteHoje: 0 }, 'R$0,00'],
  ])('%s: cor de "apertado no bloco"', (_nome, r, texto) => {
    render(<NumeroDoDia resumo={resumo(r)} noBloco />);
    expect(valor()).toHaveTextContent(texto);
    expect(valor()).toHaveClass('text-bloco-apertado');
  });

  it('metas levam o resto: R$ 0,00 na cor normal do número, porque guardar é escolha', () => {
    render(<NumeroDoDia noBloco resumo={resumo({ saldo: 20000, contasPendentes: 5000, metasPendentes: 30000, disponivel: 0, cotaDoDia: 0, restanteHoje: 0 })} />);
    expect(valor()).toHaveTextContent('R$0,00');
    expect(valor()).toHaveClass('text-bloco-numero');
    expect(valor()).not.toHaveClass('text-bloco-apertado');
  });
  it('valores mais longos pedem mais largura, e o CSS os encolhe', () => {
    expect(larguraEmEm('1.234', false)).toBeGreaterThan(larguraEmEm('123', false));
    expect(larguraEmEm('14', true)).toBeGreaterThan(larguraEmEm('14', false));
  });
});

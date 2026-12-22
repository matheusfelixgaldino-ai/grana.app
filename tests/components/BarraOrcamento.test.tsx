import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BarraOrcamento } from '@/components/BarraOrcamento';
import { resumirOrcamento } from '@/lib/orcamento/calculo';

const largura = (el: Element | null) => (el as HTMLElement | null)?.style.width;
const esquerda = (el: Element | null) => (el as HTMLElement | null)?.style.left;

describe('BarraOrcamento', () => {
  it('é um medidor com os dois números e o tempo em frase', () => {
    render(<BarraOrcamento resumo={resumirOrcamento(20000, 14240, '2026-12-19')} hoje="2026-12-19" rotulo="Orçamento de Comida" />);
    const barra = screen.getByRole('meter', { name: 'Orçamento de Comida' });
    expect(barra).toHaveAttribute('aria-valuetext', '142 reais e 40 centavos de 200 reais. Já passaram 19 dos 31 dias do mês.');
    expect(barra).toHaveAttribute('aria-valuemin', '0');
    expect(barra).toHaveAttribute('aria-valuemax', '20000');
    expect(barra).toHaveAttribute('aria-valuenow', '14240');
  });

  it('preenche a parte usada e marca hoje com um traço', () => {
    const { container } = render(<BarraOrcamento resumo={resumirOrcamento(20000, 14240, '2026-12-19')} hoje="2026-12-19" rotulo="Orçamento" />);
    expect(largura(container.querySelector('[data-parte="usada"]'))).toBe('71.2%');
    expect(esquerda(container.querySelector('[data-parte="hoje"]'))).toBe('61.29%');
  });

  it('acima de 100%, a barra fica cheia e o valor do medidor para no teto', () => {
    const { container } = render(<BarraOrcamento resumo={resumirOrcamento(9000, 9830, '2026-12-19')} hoje="2026-12-19" rotulo="Orçamento" />);
    expect(largura(container.querySelector('[data-parte="usada"]'))).toBe('100%');
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuenow', '9000');
  });

  it('a barra é sempre neutra, em qualquer estado (a cor de estado é só da régua)', () => {
    for (const gasto of [1000, 18000, 25000]) {
      const { container, unmount } = render(<BarraOrcamento resumo={resumirOrcamento(20000, gasto, '2026-12-10')} hoje="2026-12-10" rotulo="Orçamento" />);
      expect(container.innerHTML).not.toMatch(/folgado|limite|apertado/);
      unmount();
    }
  });

  it('mostra o começo e o fim do mês, e "hoje" sobre o traço, fora da leitura de tela', () => {
    const { container } = render(<BarraOrcamento resumo={resumirOrcamento(20000, 14240, '2026-12-19')} hoje="2026-12-19" rotulo="Orçamento" />);
    const eixo = container.querySelector('[aria-hidden="true"]');
    expect(eixo?.textContent).toMatch(/hoje/);
    expect(container.textContent).toMatch(/1\/12.*31\/12/);
  });
});

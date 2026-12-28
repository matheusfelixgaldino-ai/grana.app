import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { describe, it, expect } from 'vitest';
import { divisorias, ReguaFolego } from '@/components/ReguaFolego';
import { APERTADO, FOLGADO, NO_LIMITE, resumo } from '../helpers/resumo';

const FIM = '2026-12-31';

describe('ReguaFolego', () => {
  it('apertado: meter, trecho descoberto hachurado e legenda', async () => {
    const { container } = render(<ReguaFolego resumo={APERTADO} fimDoMes={FIM} />);
    const meter = screen.getByRole('meter', { name: 'Régua de fôlego' });
    expect(meter).toHaveAttribute('aria-valuemin', '0');
    expect(meter).toHaveAttribute('aria-valuemax', '24');
    expect(meter).toHaveAttribute('aria-valuenow', '21');
    expect(meter).toHaveAttribute('aria-valuetext', 'Seu dinheiro cobre 21 de 24 dias. Apertado: faltam 3 dias.');
    expect(screen.getByTestId('regua-descoberto')).toBeInTheDocument();
    expect(screen.getByText('faltam 3 dias')).toBeInTheDocument();
    expect(screen.getByText('31/12')).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('folgado: limita o valor ao mês e mostra a sobra', async () => {
    const { container } = render(<ReguaFolego resumo={FOLGADO} fimDoMes={FIM} />);
    const meter = screen.getByRole('meter');
    expect(meter).toHaveAttribute('aria-valuenow', '24');
    expect(meter).toHaveAttribute('aria-valuetext', 'Seu dinheiro cobre os 24 dias e sobram 6. Folgado.');
    expect(screen.getByText('+6 dias de sobra')).toBeInTheDocument();
    expect(screen.queryByTestId('regua-descoberto')).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('no limite com sobra', async () => {
    const { container } = render(<ReguaFolego resumo={NO_LIMITE} fimDoMes={FIM} />);
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuetext', 'Seu dinheiro cobre os 24 dias e sobram 2. No limite.');
    expect(screen.getByText('sobram 2 dias')).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('no limite sem sobra', () => {
    render(<ReguaFolego resumo={resumo({ diasCobertos: 24, cobertura: 1, diasSobra: 0 })} fimDoMes={FIM} />);
    expect(screen.getByText('chega no fim do mês, sem sobra')).toBeInTheDocument();
  });

  it('no limite abaixo de 100%: diz quanto falta, sem hachura', () => {
    render(<ReguaFolego resumo={resumo({ diasCobertos: 22.8, cobertura: 0.95, diasSobra: 0, diasFaltando: 2 })} fimDoMes={FIM} />);
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuetext', 'Seu dinheiro cobre 22 de 24 dias. No limite: faltam 2 dias.');
    expect(screen.getByText('faltam 2 dias')).toBeInTheDocument();
    expect(screen.queryByTestId('regua-descoberto')).toBeNull();
  });

  it('singular: falta 1 dia, 1 dia de sobra', () => {
    const { unmount } = render(
      <ReguaFolego resumo={{ ...APERTADO, diasCobertos: 23, cobertura: 23 / 24, diasFaltando: 1 }} fimDoMes={FIM} />,
    );
    expect(screen.getByText('falta 1 dia')).toBeInTheDocument();
    unmount();
    render(<ReguaFolego resumo={{ ...FOLGADO, diasSobra: 1 }} fimDoMes={FIM} />);
    expect(screen.getByText('+1 dia de sobra')).toBeInTheDocument();
  });

  it('sem histórico: convite em vez de régua', () => {
    render(<ReguaFolego resumo={resumo({ ritmoDiario: 0, diasCobertos: null, cobertura: null, estado: null, diasSobra: 0 })} fimDoMes={FIM} />);
    expect(screen.queryByRole('meter')).toBeNull();
    expect(screen.getByText('Registre seus gastos por alguns dias para ver seu fôlego.')).toBeInTheDocument();
  });
});

describe('ReguaFolego no cartão principal (noBloco)', () => {
  it('uma divisória entre um dia e outro até 15 dias; acima disso, uma por semana', () => {
    expect(divisorias(5)).toEqual([20, 40, 60, 80]);
    expect(divisorias(15)).toHaveLength(14);
    expect(divisorias(16)).toEqual([(7 * 100) / 16, (14 * 100) / 16]);
    expect(divisorias(28)).toEqual([25, 50, 75]);
    expect(divisorias(1)).toEqual([]);
  });

  it('mantém o meter, os textos e a hachura do apertado', async () => {
    const { container } = render(<ReguaFolego resumo={APERTADO} fimDoMes={FIM} noBloco />);
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuetext', 'Seu dinheiro cobre 21 de 24 dias. Apertado: faltam 3 dias.');
    expect(screen.getByTestId('regua-descoberto')).toHaveClass('regua-descoberto-bloco');
    expect(screen.getByText('faltam 3 dias')).toHaveClass('text-bloco-apertado');
    expect(container.querySelectorAll('[data-parte="divisoria"]')).toHaveLength(3);
    expect(await axe(container)).toHaveNoViolations();
  });
});

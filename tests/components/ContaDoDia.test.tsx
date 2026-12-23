import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ContaDoDia } from '@/components/sobre/ContaDoDia';

const saldo = () => screen.getByLabelText('Quanto você tem hoje, em reais');
const contas = () => screen.getByLabelText('Contas que ainda vencem este mês, em reais (opcional)');
const anuncio = () => screen.getByRole('status');

function hojeE(data: string) {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date(`${data}T12:00:00-03:00`) });
}
afterEach(() => vi.useRealTimers());

describe('ContaDoDia', () => {
  beforeEach(() => hojeE('2026-12-15'));

  it('anuncia o resultado uma vez, meio segundo depois de parar de digitar', () => {
    render(<ContaDoDia />);
    act(() => { vi.advanceTimersByTime(600); });
    expect(anuncio()).toHaveTextContent('Você pode gastar hoje 50 reais por dia');
    fireEvent.change(saldo(), { target: { value: '1.700' } });
    fireEvent.change(contas(), { target: { value: '' } });
    expect(anuncio()).toHaveTextContent('Você pode gastar hoje 50 reais por dia');
    act(() => { vi.advanceTimersByTime(500); });
    expect(anuncio()).toHaveTextContent('Você pode gastar hoje 100 reais por dia');
  });

  it('o resultado visível não é região viva (o anúncio é separado)', () => {
    const { container } = render(<ContaDoDia />);
    expect(container.querySelector('output')).toBeNull();
    expect(screen.getAllByRole('status')).toHaveLength(1);
  });

  it('não põe bloco dentro de span ou de p', () => {
    const { container } = render(<ContaDoDia />);
    expect(container.querySelectorAll('span div, span p, p div, p p')).toHaveLength(0);
  });

  it('disponível zero tem frase própria; negativo, outra', () => {
    render(<ContaDoDia />);
    fireEvent.change(saldo(), { target: { value: '350' } });
    expect(screen.getByText('As contas do mês levam tudo o que você tem hoje.')).toBeInTheDocument();
    fireEvent.change(saldo(), { target: { value: '100' } });
    expect(screen.getByText(/As contas do mês passam do que você tem hoje/)).toBeInTheDocument();
  });

  it('saldo vazio pede o saldo; valores inválidos têm mensagem de cada campo', () => {
    render(<ContaDoDia />);
    fireEvent.change(saldo(), { target: { value: '' } });
    expect(screen.getByText('Digite quanto você tem hoje para ver o seu R$ por dia.')).toBeInTheDocument();
    fireEvent.change(saldo(), { target: { value: 'abc' } });
    expect(screen.queryByText('Digite quanto você tem hoje para ver o seu R$ por dia.')).not.toBeInTheDocument();
    expect(saldo()).toHaveAccessibleDescription('Digite quanto você tem, por exemplo 1.200,00.');
    fireEvent.change(saldo(), { target: { value: '500' } });
    fireEvent.change(contas(), { target: { value: 'xyz' } });
    expect(contas()).toHaveAccessibleDescription('Digite o valor das contas, por exemplo 350,00, ou deixe em branco.');
    expect(saldo()).not.toHaveAttribute('aria-invalid');
  });
});

describe('ContaDoDia no último dia do mês', () => {
  beforeEach(() => hojeE('2026-12-31'));

  it('fala do último dia, sem "1 dias" nem "pelos 1 dia"', () => {
    render(<ContaDoDia />);
    expect(screen.getByText('Hoje é o último dia do mês: os R$ 850,00 são todos para hoje.')).toBeInTheDocument();
  });
});

import { describe, expect, it } from 'vitest';
import { estadoFolego } from '@/lib/folego/calculo';
import { DIAS_EXEMPLO, FIM_EXEMPLO, HOJE_EXEMPLO, lerSimulacao, resumoExemplo, simularDia } from '@/lib/landing/simulacao';

describe('lerSimulacao', () => {
  it('lê saldo e contas em BRL', () => {
    expect(lerSimulacao('1.200,00', '350')).toEqual({ saldo: 120_000, contas: 35_000 });
  });
  it('contas vazias contam como zero', () => {
    expect(lerSimulacao('500', '  ')).toEqual({ saldo: 50_000, contas: 0 });
  });
  it('sem saldo ou com valor inválido não calcula', () => {
    expect(lerSimulacao('', '100')).toBeNull();
    expect(lerSimulacao('abc', '')).toBeNull();
    expect(lerSimulacao('100', '-5')).toBeNull();
  });
});

describe('simularDia', () => {
  it('divide o que sobra das contas pelos dias que faltam, contando hoje', () => {
    // 15/12: faltam 17 dias (15 a 31). (1.200 − 350) ÷ 17 = 50,00.
    const r = simularDia({ saldo: 120_000, contas: 35_000, hoje: '2026-12-15' });
    expect(r.diasRestantes).toBe(17);
    expect(r.disponivel).toBe(85_000);
    expect(r.restanteHoje).toBe(5_000);
    expect(r.gastoHoje).toBe(0);
  });
  it('sem contas, divide o saldo inteiro', () => {
    expect(simularDia({ saldo: 3_100, contas: 0, hoje: '2026-12-01' }).restanteHoje).toBe(100);
  });
  it('contas maiores que o saldo deixam o disponível negativo (o número mostra quanto falta)', () => {
    expect(simularDia({ saldo: 10_000, contas: 20_000, hoje: '2026-12-15' }).disponivel).toBe(-10_000);
  });
  it('no último dia do mês, o dia de hoje fica com tudo', () => {
    expect(simularDia({ saldo: 4_321, contas: 0, hoje: '2026-02-28' }).restanteHoje).toBe(4_321);
  });
});

describe('resumoExemplo', () => {
  it.each(['folgado', 'no-limite', 'apertado'] as const)('o exemplo %s cai no próprio estado pelos limiares reais', (estado) => {
    const r = resumoExemplo(estado);
    expect(r.diasRestantes).toBe(DIAS_EXEMPLO);
    expect(estadoFolego(r.cobertura!)).toBe(estado);
  });
  it('as legendas dos exemplos são as do README', () => {
    expect(resumoExemplo('folgado').diasSobra).toBe(6);
    expect(resumoExemplo('no-limite')).toMatchObject({ diasSobra: 0, diasFaltando: 0 });
    expect(resumoExemplo('apertado').diasFaltando).toBe(4);
  });
});

describe('mês dos exemplos', () => {
  it('é fixo: 12/12 a 31/12, 20 dias contando hoje, e a régua fala desses 20 dias', () => {
    expect(HOJE_EXEMPLO).toBe('2026-12-12');
    expect(FIM_EXEMPLO).toBe('2026-12-31');
    expect(DIAS_EXEMPLO).toBe(20);
    expect(resumoExemplo('apertado').diasRestantes).toBe(20);
  });
});

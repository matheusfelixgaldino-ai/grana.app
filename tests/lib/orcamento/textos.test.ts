import { describe, expect, it } from 'vitest';
import { resumirOrcamento } from '@/lib/orcamento/calculo';
import { fraseDetalhe, fraseInicio, textoMedidor } from '@/lib/orcamento/textos';

const r = (gasto: number, hoje = '2026-12-19', orcamento = 20000) => resumirOrcamento(orcamento, gasto, hoje);
const espaco = (s: string) => s.replace(/\u00a0/g, ' ');
const inicio = (...a: Parameters<typeof r>) => espaco(fraseInicio(r(...a)));
const detalhe = (disponivel: number, ...a: Parameters<typeof r>) => espaco(fraseDetalhe(r(...a), disponivel));

describe('frase do Início', () => {
  it('sem aviso: só o orçamento', () => expect(inicio(14240)).toBe('de R$ 200,00'));
  it('indo rápido: descreve, sem falar em sobra', () => expect(inicio(16800)).toBe('Indo rápido: já foi 84% de R$ 200,00'));
  it('passou', () => expect(inicio(20830, '2026-12-19', 20000)).toBe('Passou R$ 8,30 do orçamento de R$ 200,00'));
});

describe('frase do detalhe', () => {
  it('sem aviso: o que sobra, em dias', () => expect(detalhe(50000, 14240)).toBe('Sobram R$ 57,60 para 13 dias.'));
  it('último dia: "para hoje"', () => expect(detalhe(50000, 14240, '2026-12-31')).toBe('Sobram R$ 57,60 para hoje.'));
  it('indo rápido', () => expect(detalhe(50000, 16800)).toBe('Indo rápido: sobram R$ 32,00 para 13 dias.'));
  it('sobra de menos de R$ 2,00 no singular', () => expect(detalhe(50000, 19900)).toBe('Indo rápido: sobra R$ 1,00 para 13 dias.'));
  it('usou tudo: conta os dias a partir de amanhã', () => {
    expect(detalhe(50000, 20000)).toBe('Você usou todo o orçamento. Ainda faltam 12 dias.');
    expect(detalhe(50000, 20000, '2026-12-30')).toBe('Você usou todo o orçamento. Ainda falta 1 dia.');
  });
  it('passou: um próximo passo, sem culpa', () => {
    expect(detalhe(50000, 20830)).toBe('Passou R$ 8,30 do orçamento. Se o mês mudou, mude o valor.');
  });
  it('sobra maior que o dinheiro do mês: diz quanto existe de verdade', () => {
    expect(detalhe(2000, 14240)).toBe('Sobram R$ 57,60 no orçamento, mas você tem R$ 20,00 até o fim do mês.');
    expect(detalhe(0, 14240)).toBe('Sobram R$ 57,60 no orçamento, mas seu dinheiro do mês já está comprometido.');
    expect(detalhe(-500, 16800)).toBe('Indo rápido: sobram R$ 32,00 no orçamento, mas seu dinheiro do mês já está comprometido.');
  });
});

describe('medidor', () => {
  it('lido em frase, com o tempo do mês', () => {
    expect(textoMedidor(r(14240))).toBe('142 reais e 40 centavos de 200 reais. Já passaram 19 dos 31 dias do mês.');
  });
});

it('nenhum texto de orçamento usa as palavras da régua', () => {
  const textos = [14240, 16800, 19900, 20000, 20830].flatMap((g) => [inicio(g), detalhe(50000, g), detalhe(0, g), textoMedidor(r(g))]);
  for (const t of textos) expect(t).not.toMatch(/folgad|limite|apertad|fôlego|cobertura/i);
});

describe('frase do detalhe: usou tudo no último dia', () => {
  it('não fala em dias que faltam', () => expect(detalhe(50000, 20000, '2026-12-31')).toBe('Você usou todo o orçamento.'));
});

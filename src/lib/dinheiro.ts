/** Dinheiro é sempre inteiro em centavos. */

const formatador = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatarBRL(centavos: number): string {
  return formatador.format(centavos / 100);
}

const INTEIRO = /^(\d+|\d{1,3}(\.\d{3})+)$/;

/**
 * Lê um valor digitado ou vindo de CSV e devolve centavos, ou null se inválido.
 * Vírgula é decimal (pontos = milhar). Sem vírgula, um ponto seguido de 1–2 dígitos no fim é decimal.
 * Rejeita negativos, mais de 2 casas e zero.
 */
export function parseValorBRL(texto: string): number | null {
  const limpo = texto.replace(/R\$/g, '').replace(/[\s ]/g, '');
  if (!limpo || !/^[\d.,]+$/.test(limpo)) return null;

  let inteiro: string;
  let decimal = '';
  if (limpo.includes(',')) {
    const partes = limpo.split(',');
    if (partes.length !== 2) return null;
    [inteiro, decimal] = partes;
    if (decimal.length < 1 || decimal.length > 2) return null;
  } else if (/^\d+\.\d{1,2}$/.test(limpo)) {
    [inteiro, decimal] = limpo.split('.');
  } else {
    inteiro = limpo;
  }
  if (!INTEIRO.test(inteiro)) return null;

  const centavos = Number(inteiro.replace(/\./g, '')) * 100 + Number(decimal.padEnd(2, '0') || '0');
  return centavos > 0 && Number.isSafeInteger(centavos) ? centavos : null;
}

/** Valor por extenso para leitor de tela ("87 reais e 50 centavos"). O sinal é dito pela frase. */
export function valorFalado(centavos: number): string {
  const abs = Math.abs(centavos);
  const reais = Math.floor(abs / 100);
  const cent = abs % 100;
  const partes: string[] = [];
  if (reais > 0) partes.push(`${reais} ${reais === 1 ? 'real' : 'reais'}`);
  if (cent > 0) partes.push(`${cent} ${cent === 1 ? 'centavo' : 'centavos'}`);
  return partes.length ? partes.join(' e ') : '0 reais';
}

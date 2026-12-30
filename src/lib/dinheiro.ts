/** Dinheiro é sempre inteiro em centavos. */

const formatador = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatarBRL(centavos: number): string {
  return formatador.format(centavos / 100);
}

/** "1.234,56", sem o "R$": o texto de um campo de valor já preenchido. Sem valor, vazio. */
export const emReais = (centavos?: number) =>
  centavos ? (centavos / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';

const INTEIRO = /^(\d+|\d{1,3}(\.\d{3})+)$/;

const semMoeda = (texto: string) => texto.replace(/R\$/g, '').replace(/[\s ]/g, '');

/**
 * "1.234,56" → centavos, sem sinal, ou null se inválido. Vírgula é decimal (pontos = milhar). Sem vírgula, um ponto
 * seguido de 1–2 dígitos no fim é decimal. Rejeita mais de 2 casas.
 */
function lerCentavos(limpo: string): number | null {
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
  return Number.isSafeInteger(centavos) ? centavos : null;
}

/** Lê um valor digitado ou vindo de CSV e devolve centavos, ou null se inválido. Rejeita negativos e zero. */
export function parseValorBRL(texto: string): number | null {
  const centavos = lerCentavos(semMoeda(texto));
  return centavos === 0 ? null : centavos;
}

/**
 * Como parseValorBRL, mas só para os campos de saldo: aceita zero e negativo. O negativo vem do sinal, no começo, ou
 * de `noNegativo` (a caixa "Estou no negativo"); os dois juntos continuam sendo um negativo só.
 */
export function parseSaldoBRL(texto: string, noNegativo = false): number | null {
  const limpo = semMoeda(texto);
  const comSinal = /^[-−]/.test(limpo);
  const centavos = lerCentavos(comSinal ? limpo.slice(1) : limpo);
  // `|| 0`: −0 é zero.
  return centavos !== null && (comSinal || noNegativo) ? -centavos || 0 : centavos;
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

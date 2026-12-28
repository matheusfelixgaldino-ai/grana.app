/**
 * Contas do número que rola (numero.ts), sem DOM. Os dígitos têm larguras diferentes (o "1" tem metade do "0"), então
 * cada casa reserva o espaço do dígito que está passando, e os vizinhos deslizam junto.
 */
export const DURACAO = 700;
export const ENTRE_DIGITOS = 50;
/** Fração do caminho entre dois dígitos em que a casa abre (o mais largo chegando) ou fecha (ele saindo). */
const RAMPA = 0.3;

/** `cubic-bezier(x1, y1, x2, y2)` como função do tempo (0 a 1): a posição usa a mesma curva da rolagem. */
export function lerCurva(css: string): (t: number) => number {
  const [x1, y1, x2, y2] = (css.match(/-?\d*\.?\d+/g) ?? []).map(Number);
  if (y2 === undefined) return (t) => Math.min(1, Math.max(0, t));
  const eixo = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s ** 2 * (1 - s) + s ** 3;
  return (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let [de, ate] = [0, 1];
    for (let i = 0; i < 24; i++) {
      const meio = (de + ate) / 2;
      if (eixo(x1, x2, meio) < t) de = meio;
      else ate = meio;
    }
    return eixo(y1, y2, (de + ate) / 2);
  };
}

/**
 * Largura de que uma casa precisa quando mostra a posição `lida` (3,4 = saindo do 3 para o 4). No meio do caminho entra a
 * `folga`: o número tem espaçamento negativo, e um dígito fora da altura normal encostaria na vírgula.
 */
export function larguraEm(lida: number, larguras: number[], folga = 0): number {
  // A posição lida da tela pode vir como 9,000000000000002: sem o limite, a casa 10 não existe e a conta vira NaN.
  const posicao = Math.min(larguras.length - 1, Math.max(0, lida));
  const [a, b] = [larguras[Math.floor(posicao)], larguras[Math.ceil(posicao)]];
  const f = posicao - Math.floor(posicao);
  return a + (b - a) * (b > a ? Math.min(1, f / RAMPA) : Math.max(0, (f - 1 + RAMPA) / RAMPA)) + folga * Math.min(1, Math.min(f, 1 - f) / (RAMPA / 3));
}

/** Tira os vales: a casa abre no máximo uma vez e fecha no máximo uma vez, sem tremer quando o "1" passa no meio. */
export function semVales(valores: number[]): number[] {
  const antes = [...valores];
  const depois = [...valores];
  for (let i = 1; i < valores.length; i++) antes[i] = Math.max(antes[i], antes[i - 1]);
  for (let i = valores.length - 2; i >= 0; i--) depois[i] = Math.max(depois[i], depois[i + 1]);
  return valores.map((_, i) => Math.min(antes[i], depois[i]));
}

/** Um caractere do número: um dígito que rola de `de` até `para`, ou "R$", ponto e vírgula, que só deslizam. */
export interface Caractere {
  digito?: { de: number; para: number; larguras: number[]; folga?: number };
  /** Quanto ele começa longe do lugar final, em px (o centro, no caso dos dígitos). */
  inicio: number;
}

/** Deslocamento de cada caractere até o lugar final, em px, quadro a quadro: `[caractere][quadro]`. */
export function deslocamentos(caracteres: Caractere[], curva: (t: number) => number): number[][] {
  const digitos = caracteres.filter((c) => c.digito).length;
  const total = duracaoTotal(digitos);
  const quadros = Math.ceil(total / (1000 / 60));
  const tempos = Array.from({ length: quadros + 1 }, (_, q) => (q / quadros) * total);
  const soma = tempos.map(() => 0);
  let k = 0;
  return caracteres.map(({ digito, inicio }) => {
    let sobra = tempos.map(() => 0);
    if (digito) {
      const { de, para, larguras, folga } = digito;
      const espera = k++ * ENTRE_DIGITOS;
      sobra = semVales(tempos.map((t) => larguraEm(de + (para - de) * curva((t - espera) / DURACAO), larguras, folga))).map((l) => l - larguras[para]);
    }
    const x = tempos.map((_, q) => soma[q] + sobra[q] / 2);
    sobra.forEach((s, q) => (soma[q] += s));
    // O que falta para partir do lugar exato (espaço entre letras, "R$", rolagem interrompida) some na mesma curva.
    const falta = inicio - x[0];
    return x.map((v, q) => v + falta * (1 - curva(tempos[q] / DURACAO)));
  });
}
export const duracaoTotal = (digitos: number) => DURACAO + ENTRE_DIGITOS * Math.max(0, digitos - 1);

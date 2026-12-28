import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

/** Contraste dos tokens de globals.css nos dois temas (DESIGN.md › Colors). */
const css = readFileSync('src/app/globals.css', 'utf8');
const [claro, resto] = css.split('@media (prefers-color-scheme: dark)');
const tokens = (trecho: string) => Object.fromEntries([...trecho.matchAll(/--([\w-]+): (#[0-9A-F]{6});/g)].map((m) => [m[1], m[2]]));
const CLARO = tokens(claro);
const TEMAS = { claro: CLARO, escuro: { ...CLARO, ...tokens(resto) } };

function luminancia(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: string, b: string) {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** As declarações de cada bloco escuro, na ordem: o do aparelho e o escolhido à mão. */
function blocosEscuros(arquivo: string) {
  const texto = readFileSync(arquivo, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
  return [/@media \(prefers-color-scheme: dark\) \{ :root:not\(\[data-tema="claro"\]\)[^{]*\{([^}]*)\}/, /\} :root\[data-tema="escuro"\][^{]*\{([^}]*)\}/].map((bloco) =>
    texto.match(bloco)![1].split(';').map((d) => d.trim()).filter(Boolean),
  );
}

it.each([['src/app/globals.css', 34], ['src/app/(site)/sobre/sobre.css', 7]])('%s: o escuro do aparelho e o escolhido têm os mesmos tokens', (arquivo, minimo) => {
  const [aparelho, escolhido] = blocosEscuros(arquivo);
  expect(aparelho.length).toBeGreaterThanOrEqual(minimo);
  expect(escolhido).toEqual(aparelho);
});

const BLOCO = ['bloco', 'bloco-luz', 'bloco-trilho'];
/** [mínimo, cor da frente, fundos em que ela aparece] */
const PARES: [number, string, string[]][] = [
  // Texto
  [4.5, 'texto', ['fundo', 'superficie', 'superficie-elevada', 'secundario-fundo', 'apertado-tint']],
  [4.5, 'texto-suave', ['fundo', 'superficie', 'superficie-elevada', 'secundario-fundo']],
  [4.5, 'acao', ['fundo', 'superficie', 'superficie-elevada', 'secundario-fundo', 'apertado-tint']],
  [4.5, 'acao-texto', ['acao', 'acao-hover']],
  [4.5, 'numero', ['fundo', 'superficie']],
  [4.5, 'estimativa', ['fundo', 'superficie']],
  [4.5, 'secundario-texto', ['secundario-fundo', 'superficie', 'fundo']],
  [4.5, 'folgado-ink', ['folgado-tint', 'fundo', 'superficie']],
  [4.5, 'limite-ink', ['limite-tint', 'fundo', 'superficie']],
  [4.5, 'apertado-ink', ['apertado-tint', 'fundo', 'superficie']],
  // Régua, bordas de campo e foco
  [3, 'folgado-fill', ['linha', 'fundo', 'superficie']],
  [3, 'limite-fill', ['linha', 'fundo', 'superficie']],
  [3, 'apertado-fill', ['linha', 'fundo', 'superficie', 'apertado-tint']],
  [3, 'linha-forte', ['fundo', 'superficie']],
  [3, 'foco', ['fundo', 'superficie', 'secundario-fundo', 'apertado-tint']],
  // Gráficos: barras, colunas e a linha do saldo
  [3, 'serie', ['superficie', 'fundo']],
  // Aviso de Desfazer: fundo invertido, com o texto e o anel de foco na cor da página
  [4.5, 'fundo', ['texto']],
  // Cartão principal do Início, também na parte mais clara do degradê (bloco-luz)
  [4.5, 'bloco-botao-texto', ['bloco-texto', 'bloco-texto-suave']],
  ...['bloco-texto', 'bloco-numero', 'bloco-texto-suave', 'bloco-folgado', 'bloco-limite', 'bloco-apertado'].map(
    (cor): [number, string, string[]] => [4.5, cor, BLOCO],
  ),
];

describe.each(Object.entries(TEMAS))('contraste no tema %s', (_tema, t) => {
  it.each(PARES.flatMap(([min, cor, fundos]) => fundos.map((fundo) => [cor, fundo, min] as const)))(
    '%s sobre %s tem %d:1 ou mais',
    (cor, fundo, min) => {
      expect(contraste(t[cor], t[fundo])).toBeGreaterThanOrEqual(min);
    },
  );
});

/** A faixa de fechamento de /sobre tem hex próprios (sobre.css). */
const [faixaClara, faixaEscura] = readFileSync('src/app/(site)/sobre/sobre.css', 'utf8').split('@media (prefers-color-scheme: dark)');
const FAIXA = { claro: tokens(faixaClara), escuro: tokens(faixaEscura) };

describe.each(Object.entries(FAIXA))('contraste da faixa de /sobre no tema %s', (_tema, t) => {
  it.each([
    ['campo-texto', 'campo'],
    ['campo-texto', 'campo-secundaria'],
    ['campo-suave', 'campo'],
    ['campo-acao-texto', 'campo-acao'],
    ['campo-acao-texto', 'campo-acao-hover'],
  ])('%s sobre %s tem 4.5:1 ou mais', (cor, fundo) => {
    expect(contraste(t[cor], t[fundo])).toBeGreaterThanOrEqual(4.5);
  });
});

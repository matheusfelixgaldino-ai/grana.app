// Gera os ícones do app: o "g" da marca, branco sobre violeta (7,33:1). Rode com: node scripts/gerar-icones.mjs
import sharp from 'sharp';

/**
 * Contorno do "g" da Bricolage Grotesque (wght 800, opsz 24, wdth 100: o corte óptico da marca no cabeçalho), em
 * unidades da fonte, com o eixo y para cima. Fica aqui como desenho para o ícone não depender da fonte instalada.
 */
const G =
  'M272 -182Q183 -182 128 -168Q72 -155 46 -128Q20 -102 20 -64Q20 -19 57 10Q93 39 163 43L163 62Q109 62 80 74Q50 86 50 116Q50 144 79 167Q107 190 174 201L174 220Q113 227 78 263Q42 298 42 356Q42 406 70 446Q98 486 154 510Q209 534 292 534L564 534L564 413L395 435L395 413Q463 404 491 382Q519 360 519 322Q519 283 492 252Q465 221 416 204Q366 187 297 187Q283 187 268 188Q252 189 216 193Q200 180 191 171Q182 161 182 153Q182 148 187 144Q192 140 201 138Q210 136 221 136L382 136Q402 136 435 134Q467 131 500 118Q532 105 554 76Q576 47 576 -6Q576 -66 544 -105Q511 -144 444 -163Q376 -182 272 -182ZM290 -52Q349 -52 381 -46Q413 -40 425 -28Q437 -16 437 3Q437 20 430 30Q423 40 412 44Q401 48 390 49Q378 50 370 50L240 50Q204 49 187 33Q170 16 170 -6Q170 -25 183 -35Q195 -45 221 -48Q247 -52 290 -52ZM286 268Q327 268 348 291Q369 313 369 348Q369 385 348 410Q326 434 287 434Q246 434 224 410Q202 385 202 348Q202 325 212 307Q221 288 240 278Q259 268 286 268Z';
const CAIXA = { esquerda: 20, direita: 576, base: -182, topo: 534 };

/** `altura`: a parte do ícone que a letra ocupa. O centro é o do desenho, não o da linha de base. */
const svg = (lado, altura) => {
  const escala = (lado * altura) / (CAIXA.topo - CAIXA.base);
  const x = lado / 2 - ((CAIXA.esquerda + CAIXA.direita) / 2) * escala;
  const y = lado / 2 + ((CAIXA.topo + CAIXA.base) / 2) * escala;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}"><rect width="100%" height="100%" fill="#5B2BE0"/><path transform="translate(${x} ${y}) scale(${escala} ${-escala})" d="${G}" fill="#FFFFFF"/></svg>`,
  );
};

const alvos = [
  ['public/icons/icon-192.png', 192, 0.64],
  ['src/app/icon.png', 192, 0.64],
  ['public/icons/icon-512.png', 512, 0.64],
  // O aparelho pode recortar em círculo: a letra inteira cabe no círculo dos 80% centrais.
  ['public/icons/icon-maskable-512.png', 512, 0.5],
];
for (const [arquivo, lado, altura] of alvos) {
  await sharp(svg(lado, altura)).png().toFile(arquivo);
  console.log('ok', arquivo);
}

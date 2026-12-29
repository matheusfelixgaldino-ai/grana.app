import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

/** O "g" branco de um ícone: a caixa do desenho e a maior distância dele até o centro. */
async function letra(arquivo: string) {
  const { data, info } = await sharp(arquivo).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const [xs, ys]: number[][] = [[], []];
  for (let i = 0; i < data.length; i += info.channels) {
    if (data[i + 1] < 150) continue; // o violeta tem verde 43; o branco, 255
    xs.push((i / info.channels) % info.width);
    ys.push(Math.floor(i / info.channels / info.width));
  }
  const [x1, x2, y1, y2] = [Math.min(...lista(xs)), Math.max(...lista(xs)), Math.min(...lista(ys)), Math.max(...lista(ys))];
  const meio = (info.width - 1) / 2;
  const raio = xs.reduce((m, x, i) => Math.max(m, Math.hypot(x - meio, ys[i] - meio)), 0);
  return { lado: info.width, x: (x1 + x2) / 2 - meio, y: (y1 + y2) / 2 - meio, raio };
}
/** Sem repetidos, para caber nos argumentos de Math.min. */
const lista = (v: number[]) => [...new Set(v)];

describe.each([
  ['public/icons/icon-192.png', 192],
  ['public/icons/icon-512.png', 512],
  ['public/icons/icon-maskable-512.png', 512],
  ['src/app/icon.png', 192],
])('%s', (arquivo, lado) => {
  it('tem a letra no centro do desenho', async () => {
    const g = await letra(arquivo);
    expect(g.lado).toBe(lado);
    expect(Math.abs(g.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(g.y)).toBeLessThanOrEqual(1);
  });
});

it('maskable: a letra cabe no círculo dos 80% centrais, que nenhum recorte alcança', async () => {
  const g = await letra('public/icons/icon-maskable-512.png');
  expect(g.raio).toBeLessThanOrEqual(g.lado * 0.4);
});

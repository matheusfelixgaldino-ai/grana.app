import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * O app (com navegação, aviso de demo e portão dos dados) vive em src/app/(app); a apresentação,
 * em src/app/(site). Uma pasta de rota solta em src/app ficaria sem a moldura do app sem ninguém notar.
 */
describe('rotas de src/app', () => {
  it('toda pasta de rota está num grupo', () => {
    const pastas = readdirSync(join(process.cwd(), 'src/app'), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);
    expect(pastas.filter((p) => !/^\(.+\)$/.test(p))).toEqual([]);
    expect(pastas).toEqual(expect.arrayContaining(['(app)', '(site)']));
  });
});

import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { pastasDeRotaSoltas } from '../helpers/rotas';

/**
 * O app (com navegação, aviso de demo e portão dos dados) vive em src/app/(app); a apresentação,
 * em src/app/(site). Uma pasta de rota solta em src/app ficaria sem a moldura do app sem ninguém notar.
 */
describe('rotas de src/app', () => {
  it('toda pasta de rota está num grupo', () => {
    const pastas = readdirSync(join(process.cwd(), 'src/app'), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);
    expect(pastasDeRotaSoltas(pastas)).toEqual([]);
    expect(pastas).toEqual(expect.arrayContaining(['(app)', '(site)']));
  });

  it('grupos e pastas privadas (_x) não são rotas; o resto é', () => {
    expect(pastasDeRotaSoltas(['(app)', '(site)', '_componentes', 'metas', '@modal'])).toEqual(['metas', '@modal']);
  });
});

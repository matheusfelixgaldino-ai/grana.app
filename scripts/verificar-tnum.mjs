// Verifica se o Figtree hospedado (mesmos binários do Google Fonts, via @fontsource-variable)
// tem a feature OpenType `tnum` (números de largura fixa). Ver DESIGN.md › Typography › Amount.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as fontkit from 'fontkit';

const dir = 'node_modules/@fontsource-variable/figtree/files';
for (const arquivo of readdirSync(dir).filter((f) => f.includes('latin') && f.endsWith('.woff2'))) {
  const font = fontkit.create(readFileSync(join(dir, arquivo)));
  const tem = font.availableFeatures.includes('tnum');
  console.log(`${arquivo}: tnum=${tem ? 'sim' : 'não'}`);
}

import { writeFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { abrir, estadoDemo, semear, type Tema } from './apoio';

/**
 * Capturas do app usadas na apresentação (/sobre) e a imagem de compartilhamento (Open Graph).
 * São telas reais com os dados de exemplo e o relógio fixo de apoio.ts. Só rodam com CAPTURAS=1:
 *   npx cross-env CAPTURAS=1 PORTA_E2E=3300 npm run capturas:sobre
 * Depois de regerar, rode o build de novo (as imagens entram no build).
 */
// O campo de data segue o idioma da interface do Chromium, não o locale do contexto.
test.use({ launchOptions: { args: ['--lang=pt-BR'] } });

test.skip(!process.env.CAPTURAS, 'defina CAPTURAS=1 para regerar as capturas da apresentação');

const TELAS = [
  { nome: 'inicio', rota: '/' },
  { nome: 'lancamentos', rota: '/lancamentos' },
];
const TEMAS: Tema[] = ['light', 'dark'];

for (const t of TELAS)
  for (const tema of TEMAS)
    test(`captura: ${t.nome} ${tema === 'dark' ? 'escuro' : 'claro'}`, async ({ browser }) => {
      // Densidade 2: nítida em tela retina; a apresentação mostra a 22rem (352px) no máximo.
      const contexto = await browser.newContext({ deviceScaleFactor: 2, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
      const page = await contexto.newPage();
      await semear(page, estadoDemo());
      await abrir(page, t.rota, { largura: 'celular', tema });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        animations: 'disabled',
        path: `public/sobre/${t.nome}-${tema === 'dark' ? 'escuro' : 'claro'}.png`,
      });
      await contexto.close();
    });

test('captura: imagem de compartilhamento (Open Graph)', async ({ page }) => {
  await semear(page, estadoDemo());
  await abrir(page, '/', { largura: { width: 1200, height: 630 } });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ animations: 'disabled', path: 'src/app/(site)/sobre/opengraph-image.png' });
  writeFileSync(
    'src/app/(site)/sobre/opengraph-image.alt.txt',
    'Tela inicial do grana.app com dados de exemplo: quanto ainda dá para gastar hoje, a régua de fôlego até o fim do mês e onde mais foi o dinheiro, com o orçamento de Comida.',
  );
});

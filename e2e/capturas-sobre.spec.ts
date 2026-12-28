import { writeFileSync } from 'node:fs';
import { test, type Browser, type Page } from '@playwright/test';
import { abrir, capturasDoDisco, estadoDemo, semear, type Tema } from './apoio';

/**
 * Capturas do app usadas na apresentação (/sobre) e a imagem de compartilhamento (Open Graph).
 * São telas reais com os dados de exemplo e o relógio fixo de apoio.ts, sem a faixa "Você está vendo dados de
 * exemplo", que ocuparia o topo (a legenda de /sobre diz o que são). Só rodam com CAPTURAS=1:
 *   npx cross-env CAPTURAS=1 PORTA_E2E=3300 npm run capturas:sobre
 * Se o tamanho de alguma mudar, atualize CAPTURAS em src/components/sobre/Captura.tsx.
 */
// O campo de data segue o idioma da interface do Chromium, não o locale do contexto.
test.use({ launchOptions: { args: ['--lang=pt-BR'] } });
// Em ordem: a imagem de compartilhamento mostra uma das capturas.
test.describe.configure({ mode: 'serial' });
test.skip(!process.env.CAPTURAS, 'defina CAPTURAS=1 para regerar as capturas da apresentação');

const CELULAR = { width: 390, height: 844 };
const MES = '[aria-labelledby="seu-mes"]';
const CAPTURAS: { nome: string; rota: string; tela: { width: number; height: number }; so?: string }[] = [
  { nome: 'inicio-celular', rota: '/', tela: CELULAR },
  { nome: 'inicio-computador', rota: '/', tela: { width: 1280, height: 800 } },
  { nome: 'mes-celular', rota: '/', tela: CELULAR, so: MES },
  // Na menor largura da versão de computador: o cartão é reduzido em /sobre, e assim os textos ficam maiores.
  { nome: 'mes-computador', rota: '/', tela: { width: 1024, height: 800 }, so: MES },
  { nome: 'lancamentos-celular', rota: '/lancamentos', tela: CELULAR },
];

/** Densidade 2: nítida em tela retina. */
async function comPagina(browser: Browser, fazer: (page: Page) => Promise<unknown>, deviceScaleFactor = 2) {
  const contexto = await browser.newContext({ deviceScaleFactor, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
  await fazer(await contexto.newPage());
  await contexto.close();
}

for (const c of CAPTURAS)
  for (const tema of ['light', 'dark'] as Tema[])
    test(`captura: ${c.nome} ${tema === 'dark' ? 'escuro' : 'claro'}`, ({ browser }) =>
      comPagina(browser, async (page) => {
        await semear(page, { ...estadoDemo(), demo: false });
        await abrir(page, c.rota, { largura: c.tela, tema });
        await page.evaluate(() => document.fonts.ready);
        await (c.so ? page.locator(c.so) : page).screenshot({
          animations: 'disabled',
          path: `public/sobre/${c.nome}-${tema === 'dark' ? 'escuro' : 'claro'}.png`,
          // O cartão sozinho: sem a pílula de navegação por cima e sem o fundo da página nos cantos.
          ...(c.so ? { style: `${c.so} { border-radius: 0 !important } nav { visibility: hidden !important }` } : {}),
        });
      }));

/** A abertura de /sobre em 1200 × 630, sem os botões, a nota e o tema, e com os textos maiores: ela é vista pequena. */
const COMPARTILHAMENTO = `
  html { overflow: hidden }
  .sobre header, .sobre [data-parte="acoes"], .sobre .bloco-principal ~ *, .sobre main > section { display: none !important }
  .sobre main > div { max-width: none !important; padding: 24px !important }
  .sobre .bloco-principal { height: 582px; padding: 44px 48px !important; grid-template-columns: 1fr 300px !important }
  .sobre .bloco-principal > * { grid-column: auto !important }
  .sobre h1 { font-size: 53px !important; white-space: nowrap }
  .sobre .frase-conta { font-size: 36px !important; line-height: 1.7 !important; max-width: none !important }
  .sobre .resposta { font-size: 25px }
  .sobre .resposta p:last-child { max-width: none !important; white-space: nowrap }
  .sobre .numero-bloco { --ideal: 190px !important }
`;

test('captura: imagem de compartilhamento (Open Graph)', ({ browser }) =>
  comPagina(browser, async (page) => {
    await capturasDoDisco(page);
    await abrir(page, '/sobre', { largura: { width: 1200, height: 630 } });
    await page.addStyleTag({ content: COMPARTILHAMENTO });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => [...document.images].some((i) => i.closest('.bloco-principal') && i.complete && i.naturalWidth > 0));
    await page.screenshot({ animations: 'disabled', path: 'src/app/(site)/sobre/opengraph-image.png' });
    writeFileSync(
      'src/app/(site)/sobre/opengraph-image.alt.txt',
      'Quanto dá para gastar hoje? Tenho R$ 1.200,00 hoje e R$ 350,00 de contas para pagar até o fim do mês: você pode gastar hoje R$ 50,00 por dia. Ao lado, o Início do grana.app no celular.',
    );
  }, 1));

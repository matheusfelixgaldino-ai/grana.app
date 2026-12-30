import { test, type Page } from '@playwright/test';
import { abrir, estadoDemo, semear, type Estado, type Tema } from './apoio';

/**
 * Prints de registrar, editar e do Início com 1 e 5 contas. Só com PRINTS_DIR:
 * `npx cross-env PRINTS_DIR=docs/prints/editar-e-registrar/depois npx playwright test e2e/editar-prints.spec.ts`.
 */
const DIR = process.env.PRINTS_DIR;
test.skip(!DIR, 'defina PRINTS_DIR para gerar os prints');
// O campo de data segue o idioma da interface do Chromium, não o locale do contexto.
test.use({ launchOptions: { args: ['--lang=pt-BR'] } });

const NOMES = ['Aluguel', 'Internet', 'Celular', 'Streaming', 'Academia'];
const meu = (contas?: number): Estado => ({
  ...estadoDemo(),
  demo: false,
  ...(contas && { contas: NOMES.slice(0, contas).map((descricao, i) => ({ id: `c${i}`, descricao, valor: 4990, diaVencimento: 18 + i, desde: '2026-12' })) }),
});
const centro = (page: Page, nome: string) => page.getByRole('form', { name: nome }).evaluate((f) => f.scrollIntoView({ block: 'start' }));

const CENAS: { nome: string; rota: string; contas?: number; inteira?: boolean; preparar?: (page: Page) => Promise<unknown> }[] = [
  { nome: 'registrar', rota: '/', preparar: async (p) => { await p.getByRole('link', { name: 'Registrar gasto' }).click(); await p.getByRole('heading', { level: 1, name: 'Lançamentos' }).waitFor(); } },
  {
    nome: 'aviso-salvo', rota: '/lancamentos',
    preparar: async (p) => { await p.getByLabel('Valor').fill('5,00'); await p.getByRole('button', { name: 'Salvar' }).click(); await p.getByText('Lançamento salvo').waitFor(); },
  },
  { nome: 'edicao-aberta', rota: '/lancamentos', preparar: async (p) => { await p.getByRole('button', { name: /^Editar Café/ }).first().click(); await centro(p, 'Editar Café'); await p.evaluate(() => scrollBy(0, -120)); } },
  { nome: 'conta-em-edicao', rota: '/ajustes', preparar: async (p) => { await p.getByRole('button', { name: 'Editar Celular' }).click(); await centro(p, 'Editar Celular'); await p.evaluate(() => scrollBy(0, -140)); } },
  { nome: 'inicio-1-conta', rota: '/', contas: 1, inteira: true },
  { nome: 'inicio-5-contas', rota: '/', contas: 5, inteira: true },
];

for (const [px, width, height] of [[390, 390, 844], [1024, 1024, 768]])
  for (const tema of ['light', 'dark'] as Tema[])
    for (const cena of CENAS)
      test(`print: ${cena.nome} ${px} ${tema}`, async ({ page }) => {
        await semear(page, meu(cena.contas));
        await abrir(page, cena.rota, { largura: { width, height }, tema });
        await cena.preparar?.(page);
        await page.mouse.move(0, 0);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(300);
        if (cena.inteira) await page.setViewportSize({ width, height: Math.max(height, await page.evaluate(() => document.documentElement.scrollHeight)) });
        await page.screenshot({ animations: 'disabled', path: `${DIR}/${cena.nome}-${px}-${tema === 'dark' ? 'escuro' : 'claro'}.png` });
      });

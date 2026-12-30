import { test, type Page } from '@playwright/test';
import { montarCopia, type DadosCopia } from '../src/lib/dados/copia';
import { CATEGORIAS_INICIAIS } from '../src/lib/categorias/catalogo';
import { abrir, encher, estadoDemo, semear, type Estado, type Tema } from './apoio';

/**
 * Prints de proteger os dados. Só com PRINTS_DIR:
 * `npx cross-env PRINTS_DIR=docs/prints/proteger-dados npx playwright test e2e/proteger-prints.spec.ts`.
 */
const DIR = process.env.PRINTS_DIR;
test.skip(!DIR, 'defina PRINTS_DIR para gerar os prints');
// O campo de data segue o idioma da interface do Chromium, não o locale do contexto.
test.use({ launchOptions: { args: ['--lang=pt-BR'] } });

const meu = (): Estado => ({ ...estadoDemo(), demo: false });
/** Uma cópia de 20/11, com menos lançamentos que o aparelho. */
const copia = (mudar = (texto: string) => texto) => {
  const { ajuste, contas, lancamentos } = estadoDemo();
  const dados = { ajuste, contas, lancamentos: lancamentos.filter((l) => l.data <= '2026-11-20'), metas: [{ id: 'v', nome: 'Viagem', valorMensal: 5000 }], categorias: CATEGORIAS_INICIAIS } as DadosCopia;
  return { name: 'grana-copia-2026-11-20.json', mimeType: 'application/json', buffer: Buffer.from(mudar(montarCopia(dados, new Date('2026-11-20T12:00:00-03:00')))) };
};
const enviar = (p: Page, arquivo = copia()) => p.getByLabel('Restaurar cópia').setInputFiles(arquivo);
const mostrar = (p: Page) => p.getByRole('region', { name: 'Cópia de segurança' }).evaluate((s) => window.scrollBy(0, s.getBoundingClientRect().top - 24));

/** Um lançamento salvo antes da regra do ano. */
const comDataRuim = (): Estado => ({ ...meu(), lancamentos: [...meu().lancamentos, { id: 'ruim', tipo: 'gasto', valor: 5000, data: '20266-12-15', descricao: 'Feira', criadoEm: '2026-12-15T10:00:00-03:00' }] });
const baixar = (p: Page) => p.getByRole('button', { name: 'Baixar cópia', exact: true }).click();
const registrar = async (p: Page) => { await p.getByLabel('Valor').fill('5,00'); await p.getByRole('button', { name: 'Salvar', exact: true }).click(); };

const CENAS: { nome: string; rota: string; ilegivel?: boolean; estado?: Estado; preparar?: (page: Page) => Promise<unknown> }[] = [
  {
    nome: 'aviso-de-falha', rota: '/lancamentos',
    preparar: async (p) => { await encher(p); await p.getByLabel('Valor').fill('5,00'); await p.getByRole('button', { name: 'Salvar', exact: true }).click(); await p.getByText(/ainda não foi salvo/).waitFor(); },
  },
  { nome: 'copia-de-seguranca', rota: '/ajustes', preparar: mostrar },
  { nome: 'restaurar-confirmacao', rota: '/ajustes', preparar: async (p) => { await enviar(p); await p.getByRole('button', { name: 'Restaurar esta cópia' }).waitFor(); await mostrar(p); } },
  { nome: 'arquivo-recusado', rota: '/ajustes', preparar: async (p) => { await enviar(p, copia((t) => t.replace(/"versao":\d+/, '"versao":99'))); await p.getByText(/versão mais nova/).waitFor(); await mostrar(p); } },
  { nome: 'ano-da-data', rota: '/lancamentos', preparar: async (p) => { await p.getByLabel('Data').fill('20266-12-15'); await registrar(p); await p.getByText('Confira o ano da data').waitFor(); } },
  { nome: 'copia-com-problema', rota: '/ajustes', estado: comDataRuim(), preparar: async (p) => { await baixar(p); await p.getByText(/não poderá ser restaurada/).waitFor(); await mostrar(p); } },
  { nome: 'aviso-copia-com-problema', rota: '/lancamentos', estado: comDataRuim(), preparar: async (p) => { await encher(p); await registrar(p); await baixar(p); await p.getByText(/não poderá ser restaurada/).waitFor(); } },
  { nome: 'dados-ilegiveis', rota: '/', ilegivel: true },
];

for (const [px, width, height] of [[390, 390, 844], [1024, 1024, 768]])
  for (const tema of ['light', 'dark'] as Tema[])
    for (const cena of CENAS)
      test(`print: ${cena.nome} ${px} ${tema}`, async ({ page }) => {
        if (cena.ilegivel) await page.addInitScript(() => localStorage.setItem('grana:v1', '{"state":{"ajuste":{"valor":3000'));
        else await semear(page, cena.estado ?? meu());
        await abrir(page, cena.rota, { largura: { width, height }, tema });
        await cena.preparar?.(page);
        await page.mouse.move(0, 0);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(300);
        // As telas de Ajustes e dos dados ilegíveis podem passar da janela: o print mostra o que a pessoa vê ao chegar.
        await page.screenshot({ animations: 'disabled', path: `${DIR}/${cena.nome}-${px}-${tema === 'dark' ? 'escuro' : 'claro'}.png` });
      });

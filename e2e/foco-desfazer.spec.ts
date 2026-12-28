import { expect, test } from '@playwright/test';
import { abrir, estadoDemo, semear, type Tema } from './apoio';

/** O aviso de Desfazer tem o fundo invertido: o anel de foco usa a cor da página, não a da ação (contraste de 3:1). */
for (const tema of ['light', 'dark'] as Tema[])
  test(`anel de foco do "Desfazer" na cor da página (${tema === 'dark' ? 'escuro' : 'claro'})`, async ({ page }) => {
    await semear(page, estadoDemo());
    await abrir(page, '/lancamentos', { largura: 'celular', tema });
    const remover = page.getByRole('button', { name: /^Remover/ }).first();
    await remover.focus();
    await page.keyboard.press('Enter');
    const desfazer = page.getByRole('button', { name: 'Desfazer' });
    await expect(desfazer).toBeVisible();
    await desfazer.focus();
    const fundo = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await expect(desfazer).toHaveCSS('outline-color', fundo);
    await expect(desfazer).toHaveCSS('outline-width', '3px');
  });

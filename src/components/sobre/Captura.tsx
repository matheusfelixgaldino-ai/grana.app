import { getImageProps } from 'next/image';

/** Tamanho das capturas: 390 × 844 (o celular de referência) com densidade 2. */
const LARGURA = 780;
const ALTURA = 1688;
/**
 * Largura exibida: no máximo 22rem (a figura); abaixo de 25rem de janela, a janela menos as margens de 1,5rem.
 * O mesmo valor vai no <source> do tema escuro, senão o navegador supõe 100vw e baixa a maior.
 */
const TAMANHOS = '(max-width: 25rem) calc(100vw - 3rem), 22rem';

/**
 * Tela real do app com os dados de exemplo, no tema do sistema de quem lê.
 * Geradas por e2e/capturas-sobre.spec.ts (ver README › Apresentação).
 */
export function Captura({ nome, alt }: { nome: string; alt: string }) {
  const comum = { alt, width: LARGURA, height: ALTURA, sizes: TAMANHOS };
  const { props: { srcSet: escuro } } = getImageProps({ ...comum, src: `/sobre/${nome}-escuro.png` });
  const { props: claro } = getImageProps({ ...comum, src: `/sobre/${nome}-claro.png` });
  return (
    <picture>
      <source media="(prefers-color-scheme: dark)" srcSet={escuro} sizes={TAMANHOS} />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- o alt vem nas props do getImageProps */}
      <img {...claro} />
    </picture>
  );
}

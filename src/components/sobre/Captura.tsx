import { getImageProps } from 'next/image';

/** Tamanho das capturas: 390 × 844 (o celular de referência) com densidade 2. */
const LARGURA = 780;
const ALTURA = 1688;

/**
 * Tela real do app com os dados de exemplo, no tema do sistema de quem lê.
 * Geradas por e2e/capturas-sobre.spec.ts (ver README › Apresentação).
 */
export function Captura({ nome, alt }: { nome: string; alt: string }) {
  const comum = { alt, width: LARGURA, height: ALTURA, sizes: '(min-width: 64rem) 22rem, 80vw' };
  const { props: { srcSet: escuro } } = getImageProps({ ...comum, src: `/sobre/${nome}-escuro.png` });
  const { props: claro } = getImageProps({ ...comum, src: `/sobre/${nome}-claro.png` });
  return (
    <picture>
      <source media="(prefers-color-scheme: dark)" srcSet={escuro} />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- o alt vem nas props do getImageProps */}
      <img {...claro} />
    </picture>
  );
}

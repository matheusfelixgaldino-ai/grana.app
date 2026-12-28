import Image from 'next/image';

/** Tamanho das capturas: 390 × 844 (o celular de referência) com densidade 2. */
const LARGURA = 780;
const ALTURA = 1688;
/** Largura exibida: no máximo 22rem (a figura); abaixo de 25rem de janela, a janela menos as margens de 1,5rem. */
const TAMANHOS = '(max-width: 25rem) calc(100vw - 3rem), 22rem';

/**
 * Tela real do app com os dados de exemplo, no tema em uso (o do aparelho ou o escolhido). As duas imagens estão na
 * página e o CSS mostra uma: a escondida não é lida nem baixada (`loading="lazy"`, o padrão do next/image).
 * Geradas por e2e/capturas-sobre.spec.ts (ver README › Apresentação).
 */
export function Captura({ nome, alt }: { nome: string; alt: string }) {
  const comum = { width: LARGURA, height: ALTURA, sizes: TAMANHOS };
  return (
    <>
      <Image {...comum} alt={alt} src={`/sobre/${nome}-claro.png`} className="block dark:hidden" />
      <Image {...comum} alt={alt} src={`/sobre/${nome}-escuro.png`} className="hidden dark:block" />
    </>
  );
}

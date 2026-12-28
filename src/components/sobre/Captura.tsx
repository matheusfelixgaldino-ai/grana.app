import Image from 'next/image';

/** Tamanho de cada captura, em px do arquivo (densidade 2). Mudou a captura, muda aqui: e2e/sobre.spec.ts confere. */
const CAPTURAS = {
  'inicio-celular': { width: 780, height: 1688 },
  'inicio-computador': { width: 2560, height: 1600 },
  'mes-celular': { width: 716, height: 1132 },
  'mes-computador': { width: 1920, height: 968 },
  'lancamentos-celular': { width: 780, height: 1688 },
} as const;

/**
 * Tela real do app com os dados de exemplo, no tema em uso (o do aparelho ou o escolhido). As duas imagens estão na
 * página e o CSS mostra uma: a escondida não é lida nem baixada (`loading="lazy"`, o padrão do next/image).
 * `tamanhos`: a largura exibida, para o navegador escolher o arquivo.
 * Geradas por e2e/capturas-sobre.spec.ts (ver README › Apresentação).
 */
export function Captura({ nome, alt, tamanhos }: { nome: keyof typeof CAPTURAS; alt: string; tamanhos: string }) {
  const comum = { ...CAPTURAS[nome], sizes: tamanhos };
  return (
    <>
      <Image {...comum} alt={alt} src={`/sobre/${nome}-claro.png`} className="block dark:hidden" />
      <Image {...comum} alt={alt} src={`/sobre/${nome}-escuro.png`} className="hidden dark:block" />
    </>
  );
}

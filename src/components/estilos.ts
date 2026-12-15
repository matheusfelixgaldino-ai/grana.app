/** Classes compartilhadas dos componentes (DESIGN.md › Components). */
export const botaoPrimario =
  'inline-flex min-h-[3.25rem] w-full items-center justify-center rounded-full py-2 text-center leading-tight bg-acao px-6 font-semibold text-acao-texto transition-[background-color,transform] duration-150 hover:bg-acao-hover active:scale-[0.98] motion-reduce:transition-none';

export const botaoSecundario =
  'inline-flex min-h-[3.25rem] w-full items-center justify-center rounded-full py-2 text-center leading-tight bg-secundario-fundo px-6 font-semibold text-secundario-texto transition-colors duration-150 hover:brightness-95';

export const botaoFantasma =
  'inline-flex min-h-12 items-center rounded-[10px] px-2 font-semibold text-acao underline-offset-4 hover:underline';

export const cartao = 'rounded-[22px] bg-superficie p-6';

export const tituloTela = 'font-display text-[1.75rem] font-bold leading-[1.1] tracking-[-0.02em]';

export const tituloSecao = 'font-display text-[1.25rem] font-semibold leading-[1.2] tracking-[-0.01em]';

/** Espaço sob o conteúdo: abaixo de 1024px a barra inferior cobre o fim da tela; com o trilho/lateral, não. */
export const paddingInferiorMain = 'pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-16';

/** Tela de coluna única (primeiro saldo, erro de armazenamento): a coluna do celular, centralizada em qualquer largura. */
export const colunaTela = 'mx-auto flex w-full max-w-[480px] flex-col px-6 pt-8 md:max-w-[560px] md:px-8';

/**
 * Tela em duas colunas a partir de 1024px (DESIGN.md › Layout): a da esquerda é a coluna-âncora,
 * com a largura do celular (30rem em lg, 35rem em xl); a da direita é a de apoio.
 * Abaixo de 1024px, uma coluna só, igual ao celular.
 */
export const gradeTela =
  'mx-auto w-full max-w-[480px] px-6 pt-8 md:max-w-[560px] md:px-8 lg:grid lg:max-w-[56rem] lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] lg:items-start lg:gap-12 lg:px-12 lg:pt-10 xl:max-w-[68rem] xl:grid-cols-[minmax(0,35rem)_minmax(0,1fr)] xl:gap-20';

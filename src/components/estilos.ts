/** Classes compartilhadas dos componentes (DESIGN.md › Components). */
export const botaoPrimario =
  'inline-flex h-[52px] w-full items-center justify-center rounded-full bg-acao px-6 font-semibold text-acao-texto transition-[background-color,transform] duration-150 hover:bg-acao-hover active:scale-[0.98] motion-reduce:transition-none';

export const botaoSecundario =
  'inline-flex h-[52px] w-full items-center justify-center rounded-full bg-secundario-fundo px-6 font-semibold text-secundario-texto transition-colors duration-150 hover:brightness-95';

export const botaoFantasma =
  'inline-flex min-h-12 items-center rounded-[10px] px-2 font-semibold text-acao underline-offset-4 hover:underline';

export const cartao = 'rounded-[22px] bg-superficie p-6';

export const tituloTela = 'font-display text-[1.75rem] font-bold leading-[1.1] tracking-[-0.02em]';

export const tituloSecao = 'font-display text-[1.25rem] font-semibold leading-[1.2] tracking-[-0.01em]';

/** Espaço sob o conteúdo: abaixo de 1024px a barra inferior cobre o fim da tela; com o trilho/lateral, não. */
export const paddingInferiorMain = 'pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-16';

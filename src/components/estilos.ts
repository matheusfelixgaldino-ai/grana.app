/** Classes compartilhadas dos componentes (DESIGN.md › Components). */
export const botaoPrimario =
  'inline-flex min-h-[3.25rem] w-full items-center justify-center rounded-full py-2 text-center leading-tight bg-acao px-6 font-semibold text-acao-texto transition-[background-color,transform] duration-150 hover:bg-acao-hover active:scale-[0.98] motion-reduce:transition-none';

export const botaoSecundario =
  'inline-flex min-h-[3.25rem] w-full items-center justify-center rounded-full py-2 text-center leading-tight bg-secundario-fundo px-6 font-semibold text-secundario-texto transition-colors duration-150 hover:brightness-95';

export const botaoFantasma =
  'inline-flex min-h-12 items-center rounded-[10px] px-2 font-semibold text-acao underline-offset-4 hover:underline';

/** Botão branco: só no cartão roxo do Início ("Registrar gasto"), do primeiro saldo ("Começar") e de /sobre ("Abrir o app") (DESIGN.md › Buttons). */
export const botaoBloco =
  'inline-flex min-h-[3.25rem] w-full items-center justify-center rounded-full py-2 text-center leading-tight bg-bloco-texto px-[1.625rem] font-semibold text-bloco-botao-texto transition-[background-color,transform] duration-150 hover:bg-bloco-texto-suave active:scale-[0.98] motion-reduce:transition-none';

/** Opção de um grupo de rádio (Gasto/Entrada, Tema): o input fica dentro, escondido. */
export const opcaoRadio =
  'flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full py-1 text-center leading-tight border border-linha-forte font-semibold has-[:checked]:border-acao has-[:checked]:bg-secundario-fundo has-[:checked]:text-secundario-texto has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-foco';

/** Cartões do Início: o título fica dentro do cartão (DESIGN.md › Cards). */
export const cartaoInicio = 'rounded-[26px] bg-superficie p-6';

/** Cartões de Lançamentos e de Ajustes: como os do Início, com menos respiro no celular. */
export const cartaoLancamentos = 'rounded-[26px] bg-superficie p-[20px] lg:p-6';

export const tituloTela = 'font-display text-[1.75rem] font-bold leading-[1.1] tracking-[-0.02em]';

export const tituloSecao = 'font-display text-[1.25rem] font-semibold leading-[1.2] tracking-[-0.01em]';

/** Espaço sob o conteúdo: abaixo de 1024px a pílula de navegação flutua sobre o fim da tela; com o cabeçalho, não. */
export const paddingInferiorMain = 'pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-16';

/** Título de Lançamentos e de Ajustes. Com fonte a 200% em 360px, a palavra é mais larga que a tela: para de crescer em 13vw. */
export const tituloPagina = `${tituloTela} mb-4 max-lg:text-[min(1.75rem,13vw)] lg:mb-5 lg:text-[2rem]`;

/** Largura do Início, de Lançamentos, de Ajustes, de /sobre, do cabeçalho e do aviso de exemplo: todos alinham nas bordas (e, no celular, com a pílula). */
export const larguraInicio = 'mx-auto w-full max-w-[592px] px-4 lg:max-w-[1200px] lg:px-8';

/** Tela de coluna única (página não encontrada, carregando): a coluna do celular, centralizada em qualquer largura. */
export const colunaTela = 'mx-auto flex w-full max-w-[480px] flex-col px-6 pt-8 md:max-w-[560px] md:px-8';

/** Lista dentro do cartão de uma seção de Ajustes: a folga das linhas não soma ao espaço entre os blocos. */
export const listaSecao = '-my-2 flex flex-col divide-y divide-linha';

/** Formulário de um item novo, embaixo da lista. */
export const formNovo = 'border-t border-linha pt-5';

/** Ícone de uma linha: quadrado de 40px com cantos de 14px (DESIGN.md › Categoria). */
export const quadradoIcone = 'inline-flex size-10 shrink-0 items-center justify-center rounded-[14px]';

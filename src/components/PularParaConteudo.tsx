/** Primeiro item do Tab: pula a navegação e leva o foco ao conteúdo (#conteudo no layout). */
export function PularParaConteudo() {
  return (
    <a
      href="#conteudo"
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-30 focus:inline-flex focus:min-h-12 focus:items-center focus:rounded-full focus:bg-acao focus:px-5 focus:font-semibold focus:text-acao-texto"
    >
      Pular para o conteúdo
    </a>
  );
}

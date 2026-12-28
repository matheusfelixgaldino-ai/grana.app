/** Tema escolhido à mão. Sem escolha, o app segue o aparelho (DESIGN.md › Tema escuro). */
export type Tema = 'claro' | 'escuro';

/** Chave própria: não entra em grana:v1, e apagar ou importar dados não muda o tema. */
export const CHAVE_TEMA = 'grana:tema';

/** Cor da barra do navegador: o `--fundo` de cada tema (globals.css). */
export const COR_DA_BARRA: Record<Tema, string> = { claro: '#F5F3FB', escuro: '#0F0918' };

export const ehTema = (v: unknown): v is Tema => v === 'claro' || v === 'escuro';

/**
 * Marca a escolha no documento: `data-tema` no <html> e uma <meta name="theme-color"> antes das do aparelho
 * (vale a primeira que serve). Sem escolha, tira as duas.
 */
export function marcarTema(tema: Tema | null, cor: string) {
  const raiz = document.documentElement;
  let barra = document.getElementById('cor-da-barra') as HTMLMetaElement | null;
  if (!tema) {
    raiz.removeAttribute('data-tema');
    barra?.remove();
    return;
  }
  raiz.setAttribute('data-tema', tema);
  if (!barra) {
    barra = document.createElement('meta');
    barra.id = 'cor-da-barra';
    barra.name = 'theme-color';
    document.head.prepend(barra);
  }
  barra.content = cor;
}

/** Roda no <head>, antes da primeira pintura: a tela nunca aparece no tema errado. */
export const SCRIPT_TEMA = `(function(){try{var c=${JSON.stringify(COR_DA_BARRA)},t=localStorage.getItem('${CHAVE_TEMA}');if(t!=='claro'&&t!=='escuro')return;var d=document,m=d.createElement('meta');d.documentElement.setAttribute('data-tema',t);m.id='cor-da-barra';m.name='theme-color';m.content=c[t];d.head.prepend(m)}catch(e){}})()`;

/** Logo depois dos botões: o marcado já sai certo para o leitor de tela antes de o React assumir. */
export const SCRIPT_BOTOES = `(function(){var t=document.documentElement.getAttribute('data-tema')||(matchMedia('(prefers-color-scheme: dark)').matches?'escuro':'claro');document.querySelectorAll('[data-botao-tema]').forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-botao-tema')===t))})})()`;

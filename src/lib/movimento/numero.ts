'use client';

import { useLayoutEffect, type RefObject } from 'react';
import { curva, memoria, podeAnimar } from './inicio';

/** Posição de cada casa, da direita para a esquerda: 0 e 1 são os centavos. Fração = no meio do caminho entre dois dígitos. */
type Casas = number[];
const casasDe = (centavos: number): Casas => [...String(Math.abs(centavos)).padStart(3, '0')].reverse().map(Number);

let atual: { parar(): Casas } | null = null;

function criar(estilo: Partial<CSSStyleDeclaration>, texto = '') {
  const e = document.createElement('span');
  Object.assign(e.style, estilo);
  e.textContent = texto;
  return e;
}

/**
 * Rola cada dígito de `de` até o número já escrito em `valor`. O texto de verdade fica no lugar, invisível, e uma
 * camada desenha cada caractere na posição medida dele: nada muda no layout. No fim a camada sai e sobra só o texto.
 */
function rolar(caixa: HTMLElement, valor: HTMLElement, de: Casas, cores: { base: string; de: string; para: string }) {
  const origem = caixa.getBoundingClientRect();
  const camada = criar({ position: 'absolute', inset: '0', pointerEvents: 'none' });
  camada.dataset.parte = 'rolagem';
  const tiras: { tira: HTMLElement; altura: number; casa: number; digito: number }[] = [];
  const caracteres: { texto: Text; i: number }[] = [];
  const textos = document.createTreeWalker(valor, NodeFilter.SHOW_TEXT);
  for (let t = textos.nextNode() as Text | null; t; t = textos.nextNode() as Text | null)
    for (let i = 0; i < t.length; i++) caracteres.push({ texto: t, i });
  let casa = caracteres.filter((c) => /\d/.test(c.texto.data[c.i])).length;

  for (const { texto, i } of caracteres) {
    const trecho = document.createRange();
    trecho.setStart(texto, i);
    trecho.setEnd(texto, i + 1);
    const r = trecho.getBoundingClientRect();
    const fonte = getComputedStyle(texto.parentElement!);
    const corpo = parseFloat(fonte.fontSize);
    const lugar = { position: 'absolute', left: `${r.left - origem.left}px`, fontSize: fonte.fontSize, letterSpacing: '0', whiteSpace: 'pre', lineHeight: `${r.height}px` };
    const c = texto.data[i];
    if (!/\d/.test(c)) {
      camada.append(criar({ ...lugar, top: `${r.top - origem.top}px` }, c));
      continue;
    }
    // A janela mostra só a altura da linha: os dígitos que passam não invadem o rótulo nem a frase de baixo.
    const corte = Math.max(0, (r.height - corpo * 0.95) / 2);
    const janela = criar({ ...lugar, top: `${r.top - origem.top + corte}px`, width: `${r.width - (parseFloat(fonte.letterSpacing) || 0)}px`, height: `${r.height - corte * 2}px` });
    janela.className = 'numero-janela';
    const tira = criar({ display: 'block', marginTop: `${-corte}px` });
    for (let d = 0; d < 10; d++) tira.append(criar({ display: 'flex', justifyContent: 'center', height: `${r.height}px` }, String(d)));
    janela.append(tira);
    camada.append(janela);
    tiras.push({ tira, altura: r.height, casa: --casa, digito: Number(c) });
  }

  camada.className = `${cores.base} ${cores.de}`;
  caixa.append(camada);
  valor.style.opacity = '0';
  if (cores.de !== cores.para) {
    void getComputedStyle(camada).color; // fixa a cor de antes, para a transição partir dela
    camada.className = `${cores.base} ${cores.para}`;
  }
  const easing = curva();
  const animacoes = tiras.map(({ tira, altura, casa: n, digito }, k) =>
    tira.animate(
      [{ transform: `translateY(${-(de[n] ?? 0) * altura}px)` }, { transform: `translateY(${-digito * altura}px)` }],
      { duration: 700, delay: k * 50, easing, fill: 'both' },
    ),
  );

  const esta = {
    parar() {
      const casas: Casas = [];
      for (const { tira, altura, casa: n } of tiras) casas[n] = -new DOMMatrix(getComputedStyle(tira).transform).m42 / altura;
      camada.remove();
      valor.style.opacity = '';
      window.removeEventListener('resize', terminar);
      document.fonts?.removeEventListener('loadingdone', terminar);
      if (atual === esta) atual = null;
      return casas;
    },
  };
  const terminar = () => void (atual === esta && esta.parar());
  // As posições foram medidas agora: se a tela ou a fonte mudar no meio, mostra logo o texto final.
  window.addEventListener('resize', terminar);
  document.fonts?.addEventListener('loadingdone', terminar);
  Promise.all(animacoes.map((a) => a.finished)).then(terminar, () => {});
  atual = esta;
}

/**
 * O número do dia rola do zero na entrada e, depois, do último valor que o Início mostrou, também na volta de outra
 * tela. `base` são as classes da fonte; `cor`, a classe da cor.
 */
export function useNumeroRolando(caixa: RefObject<HTMLElement | null>, valor: RefObject<HTMLElement | null>, centavos: number, cor: string, base: string) {
  useLayoutEffect(() => {
    const antes = memoria.numero;
    memoria.numero = { centavos, cor };
    if (antes?.centavos === centavos || !caixa.current || !valor.current) return;
    // Mudou no meio da rolagem: continua de onde cada dígito está.
    const noMeio = atual?.parar();
    if (!podeAnimar()) return;
    rolar(caixa.current, valor.current, noMeio ?? casasDe(antes?.centavos ?? 0), { base, de: antes?.cor ?? cor, para: cor });
  }, [caixa, valor, centavos, cor, base]);
}

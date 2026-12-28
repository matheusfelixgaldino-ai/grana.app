'use client';

import { useLayoutEffect, type RefObject } from 'react';
import { deslocamentos, duracaoTotal, DURACAO, ENTRE_DIGITOS, lerCurva, type Caractere } from './casas';
import { animar, curva, memoria, podeAnimar } from './inicio';

/** Posição de cada casa, da direita para a esquerda: 0 e 1 são os centavos. Fração = no meio do caminho entre dois dígitos. */
type Casas = number[];
const casasDe = (centavos: number): Casas => [...String(Math.abs(centavos)).padStart(3, '0')].reverse().map(Number);
/** Onde uma rolagem parou: os dígitos e, se o número novo tiver o mesmo formato, o lugar de cada caractere. */
interface Parada {
  casas: Casas;
  formato: string;
  centros: number[];
}

let atual: { parar(): Parada } | null = null;

function criar(estilo: Partial<CSSStyleDeclaration>, texto = '') {
  const e = document.createElement('span');
  Object.assign(e.style, estilo);
  e.textContent = texto;
  return e;
}

/** Cada caractere escrito em `raiz`, na ordem, com o retângulo dele. */
function medir(raiz: HTMLElement) {
  const caracteres: { c: string; r: DOMRect; fonte: CSSStyleDeclaration }[] = [];
  const textos = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  for (let t = textos.nextNode() as Text | null; t; t = textos.nextNode() as Text | null)
    for (let i = 0; i < t.length; i++) {
      const trecho = document.createRange();
      trecho.setStart(t, i);
      trecho.setEnd(t, i + 1);
      caracteres.push({ c: t.data[i], r: trecho.getBoundingClientRect(), fonte: getComputedStyle(t.parentElement!) });
    }
  return caracteres;
}
/** Em em: o espaçamento negativo de `.numero-bloco`, devolvido enquanto o dígito passa. */
const FOLGA = 0.04;
const ehDigito = (c: string) => /\d/.test(c);
/** O centro do caractere, sem o espaço entre letras, que o navegador soma à direita. */
const centro = ({ r, fonte }: ReturnType<typeof medir>[number]) => r.left + (r.width - (parseFloat(fonte.letterSpacing) || 0)) / 2;

/** O número final com os dígitos de antes no lugar dos dele: de onde cada caractere parte. */
function medirAntes(caixa: HTMLElement, valor: HTMLElement, de: Casas) {
  const copia = valor.cloneNode(true) as HTMLElement;
  Object.assign(copia.style, { position: 'absolute', left: '0', visibility: 'hidden' });
  const textos: Text[] = [];
  const nos = document.createTreeWalker(copia, NodeFilter.SHOW_TEXT);
  while (nos.nextNode()) textos.push(nos.currentNode as Text);
  let casa = 0;
  for (const t of textos.reverse()) t.data = [...t.data].reverse().map((c) => (ehDigito(c) ? Math.round(de[casa++] ?? 0) : c)).reverse().join('');
  caixa.append(copia);
  const medidas = medir(copia);
  copia.remove();
  return medidas;
}

/**
 * Rola cada dígito de `de` até o número já escrito em `valor`. O texto de verdade fica no lugar, invisível, e uma
 * camada desenha cada caractere na posição medida dele: nada muda no layout. Enquanto rola, cada caractere desliza do
 * lugar que tinha no número anterior até o final (casas.ts). No fim a camada sai e sobra só o texto.
 */
function rolar(caixa: HTMLElement, valor: HTMLElement, partida: Casas | Parada, cores: { base: string; de: string; para: string }) {
  const origem = caixa.getBoundingClientRect();
  const camada = criar({ position: 'absolute', inset: '0', pointerEvents: 'none' });
  camada.dataset.parte = 'rolagem';
  camada.className = `${cores.base} ${cores.de}`;
  const parada = Array.isArray(partida) ? null : partida;
  const de = parada ? parada.casas : (partida as Casas);

  const caracteres = medir(valor);
  const formato = caracteres.map(({ c }) => (ehDigito(c) ? '0' : c)).join('');
  const antes = medirAntes(caixa, valor, de);
  let casa = caracteres.filter(({ c }) => ehDigito(c)).length;
  const larguras = new Map<string, number[]>();
  const linhas: { peca: HTMLElement; tira?: HTMLElement; altura: number; casa: number; dados: Caractere }[] = [];
  caixa.append(camada);

  caracteres.forEach((este, i) => {
    const { c, r, fonte } = este;
    const corpo = parseFloat(fonte.fontSize);
    const lugar = { position: 'absolute', left: `${r.left - origem.left}px`, fontSize: fonte.fontSize, letterSpacing: '0', whiteSpace: 'pre', lineHeight: `${r.height}px` };
    const inicio = (parada?.formato === formato ? parada.centros[i] : centro(antes[i]) - origem.left) - (centro(este) - origem.left);
    if (!ehDigito(c)) {
      const peca = criar({ ...lugar, top: `${r.top - origem.top}px` }, c);
      camada.append(peca);
      linhas.push({ peca, altura: 0, casa: -1, dados: { inicio } });
      return;
    }
    // A janela mostra só a altura da linha: os dígitos que passam não invadem o rótulo nem a frase de baixo.
    const corte = Math.max(0, (r.height - corpo * 0.95) / 2);
    const janela = criar({ ...lugar, top: `${r.top - origem.top + corte}px`, width: `${r.width - (parseFloat(fonte.letterSpacing) || 0)}px`, height: `${r.height - corte * 2}px` });
    janela.className = 'numero-janela';
    const tira = criar({ display: 'block', marginTop: `${-corte}px` });
    for (let d = 0; d < 10; d++) {
      const linha = criar({ display: 'flex', justifyContent: 'center', height: `${r.height}px` });
      linha.append(criar({}, String(d)));
      tira.append(linha);
    }
    janela.append(tira);
    camada.append(janela);
    if (!larguras.has(fonte.fontSize)) larguras.set(fonte.fontSize, [...tira.children].map((l) => l.firstElementChild!.getBoundingClientRect().width));
    const n = --casa;
    linhas.push({ peca: janela, tira, altura: r.height, casa: n, dados: { inicio, digito: { de: de[n] ?? 0, para: Number(c), larguras: larguras.get(fonte.fontSize)!, folga: corpo * FOLGA } } });
  });

  valor.style.opacity = '0';
  if (cores.de !== cores.para) {
    void getComputedStyle(camada).color; // fixa a cor de antes, para a transição partir dela
    camada.className = `${cores.base} ${cores.para}`;
  }
  const easing = curva();
  const xs = deslocamentos(linhas.map((l) => l.dados), lerCurva(easing));
  const digitos = linhas.filter((l) => l.tira);
  const animacoes = digitos.map(({ tira, altura, dados }, k) =>
    tira!.animate(
      [{ transform: `translateY(${-dados.digito!.de * altura}px)` }, { transform: `translateY(${-dados.digito!.para * altura}px)` }],
      { duration: DURACAO, delay: k * ENTRE_DIGITOS, easing, fill: 'both' },
    ),
  );
  linhas.forEach(({ peca }, i) => {
    if (xs[i].some((x) => Math.abs(x) > 0.01)) peca.animate(xs[i].map((x) => ({ transform: `translateX(${x.toFixed(2)}px)` })), { duration: duracaoTotal(digitos.length), fill: 'both' });
  });

  const esta = {
    parar() {
      const casas: Casas = [];
      for (const { tira, altura, casa: n } of digitos) casas[n] = -new DOMMatrix(getComputedStyle(tira!).transform).m42 / altura;
      const centros = linhas.map(({ peca }, i) => centro(caracteres[i]) - origem.left + new DOMMatrix(getComputedStyle(peca).transform).m41);
      camada.remove();
      valor.style.opacity = '';
      window.removeEventListener('resize', terminar);
      document.fonts?.removeEventListener('loadingdone', terminar);
      if (atual === esta) atual = null;
      return { casas, formato, centros };
    },
  };
  const terminar = () => void (atual === esta && esta.parar());
  // As posições foram medidas agora: se a tela ou a fonte mudar no meio, mostra logo o texto final.
  window.addEventListener('resize', terminar);
  document.fonts?.addEventListener('loadingdone', terminar);
  Promise.all(animacoes.map((a) => a.finished)).then(terminar, () => {});
  atual = esta;
}

/** O último número que a abertura de /sobre mostrou; null = a página acabou de carregar. Separado da memória do Início. */
let naAbertura: number | null = null;

/** Em /sobre, o número rola do zero uma vez, ao abrir a página; depois, quem digita vê o novo num fade de 200ms. */
function apresentar(caixa: HTMLElement, valor: HTMLElement, centavos: number, cor: string, base: string) {
  const antes = naAbertura;
  naAbertura = centavos;
  if (antes === centavos) return;
  atual?.parar();
  if (!podeAnimar()) return;
  if (antes === null) rolar(caixa, valor, casasDe(0), { base, de: cor, para: cor });
  else animar(caixa.parentElement!, [{ opacity: 0 }, { opacity: 1 }], 200);
}

/**
 * O número do dia rola do zero na entrada e, depois, do último valor que o Início mostrou, também na volta de outra
 * tela. `base` são as classes da fonte; `cor`, a classe da cor. `naApresentacao`: a abertura de /sobre.
 */
export function useNumeroRolando(caixa: RefObject<HTMLElement | null>, valor: RefObject<HTMLElement | null>, centavos: number, cor: string, base: string, naApresentacao = false) {
  useLayoutEffect(() => {
    if (naApresentacao) {
      if (caixa.current && valor.current) apresentar(caixa.current, valor.current, centavos, cor, base);
      return;
    }
    const antes = memoria.numero;
    memoria.numero = { centavos, cor };
    if (antes?.centavos === centavos || !caixa.current || !valor.current) return;
    // Mudou no meio da rolagem: continua de onde cada dígito está.
    const noMeio = atual?.parar();
    if (!podeAnimar()) return;
    rolar(caixa.current, valor.current, noMeio ?? casasDe(antes?.centavos ?? 0), { base, de: antes?.cor ?? cor, para: cor });
  }, [caixa, valor, centavos, cor, base, naApresentacao]);
}

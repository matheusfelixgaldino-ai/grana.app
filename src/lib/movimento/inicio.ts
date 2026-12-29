'use client';

import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

/**
 * Movimento do Início (DESIGN.md › Movimento). O Next mantém a tela montada e escondida ao trocar de rota, e uma
 * animação em CSS recomeçaria a cada volta. Aqui tudo é disparado uma vez, por efeito, com o que o Início já mostrou
 * guardado só em memória: recarregar a página começa do zero.
 */
interface Memoria {
  /** A entrada já aconteceu nesta página. */
  entrou: boolean;
  entrouEm: number;
  /** O último número que o Início mostrou, em centavos, e a classe da cor dele. */
  numero: { centavos: number; cor: string } | null;
  /** O último número que a abertura de /sobre mostrou, separado do Início; null = a página acabou de carregar. */
  numeroNaApresentacao: number | null;
  regua: number | null;
  barras: Map<string, number> | null;
  /** O que já cresceu ao entrar na tela. */
  vistos: Set<string>;
  /** Lançamentos salvos pelo formulário desde a última vez que o Início apareceu. */
  registrados: string[];
}
const nova = (): Memoria => ({ entrou: false, entrouEm: -Infinity, numero: null, numeroNaApresentacao: null, regua: null, barras: null, vistos: new Set(), registrados: [] });
export const memoria = nova();
/** Como se a página tivesse acabado de carregar (testes). */
export const esquecer = () => void Object.assign(memoria, nova());

export const movimentoReduzido = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
/** Sem a API (ou com movimento reduzido), tudo já aparece no estado final. */
export const podeAnimar = () => typeof Element.prototype.animate === 'function' && !movimentoReduzido();
const telaLarga = () => window.matchMedia('(min-width: 64rem)').matches;
/** A curva única do app: o token `--curva` de globals.css. */
export const curva = () => getComputedStyle(document.documentElement).getPropertyValue('--curva').trim() || 'ease-out';

/** Anima até o estado final do próprio elemento; durante a espera, ele fica no primeiro quadro. */
export function animar(el: Element, quadros: Keyframe[], duracao: number, espera = 0): Animation {
  return el.animate(quadros, { duration: duracao, delay: espera, easing: curva(), fill: 'backwards' });
}
const deLado = (de: number) => [{ transform: `scaleX(${de})`, transformOrigin: 'left' }, { transform: 'none', transformOrigin: 'left' }];

/** Se `el` ainda estiver crescendo, para a animação e devolve a fração que aparece na tela; parado, é 1. */
function interromper(el: HTMLElement) {
  const rodando = el.getAnimations?.() ?? [];
  if (!rodando.length) return 1;
  const escala = new DOMMatrix(getComputedStyle(el).transform).a;
  rodando.forEach((a) => a.cancel());
  return escala;
}

/** Os cartões sobem em sequência, na ordem do DOM. Uma vez por carregamento da página. */
export function useEntrada(grade: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    if (memoria.entrou) return;
    memoria.entrou = true;
    if (!podeAnimar() || !grade.current) return;
    memoria.entrouEm = performance.now();
    // O desfoque pesa em celular: só na versão de 1024px ou mais.
    const desfoque = telaLarga();
    [...grade.current.children].forEach((cartao, i) =>
      animar(cartao, [
        { opacity: 0, transform: 'translateY(14px)', ...(desfoque && { filter: 'blur(8px)' }) },
        { opacity: 1, transform: 'none', ...(desfoque && { filter: 'blur(0px)' }) },
      ], 500, i * 70),
    );
  }, [grade]);
}

/** A régua cresce na entrada e, depois, vai do tamanho anterior ao novo. */
export function useRegua(barra: RefObject<HTMLElement | null>, parte: number | null) {
  useLayoutEffect(() => {
    const antes = memoria.regua;
    memoria.regua = parte;
    if (!barra.current || !parte || antes === parte || !podeAnimar()) return;
    if (!memoria.entrou) animar(barra.current, deLado(0), 700, 250);
    else if (antes !== null) animar(barra.current, deLado((antes * interromper(barra.current)) / parte), 500);
  }, [barra, parte]);
}

/**
 * Prepara as animações paradas no primeiro quadro e as solta quando `ref` entra na tela pela primeira vez. Se não der
 * para saber quando isso acontece, tudo aparece pronto. `chave`: os dados; se mudarem antes disso, prepara de novo.
 */
function useAoAparecer(ref: RefObject<HTMLElement | null>, nome: string, pronto: boolean, chave: string, preparar: (el: HTMLElement) => Animation[]) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !pronto || memoria.vistos.has(nome)) return;
    if (!podeAnimar() || typeof IntersectionObserver === 'undefined') {
      memoria.vistos.add(nome);
      return;
    }
    const animacoes = preparar(el);
    animacoes.forEach((a) => a.pause());
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada.isIntersecting) return;
        observador.disconnect();
        memoria.vistos.add(nome);
        // Junto com a entrada, espera o cartão aparecer, como a régua.
        const espera = performance.now() - memoria.entrouEm < 500 ? 250 : 0;
        animacoes.forEach((a) => {
          a.effect!.updateTiming({ delay: Number(a.effect!.getTiming().delay) + espera });
          a.play();
        });
      },
      // Assim que um pedaço fica à vista, para nunca mostrar um gráfico vazio. No celular, a pílula cobre o fim da tela.
      { rootMargin: `0px 0px -${telaLarga() ? 48 : 128}px 0px` },
    );
    observador.observe(el);
    // No papel não há rolagem: o que ainda espera sai pronto.
    const imprimir = () => {
      if (memoria.vistos.has(nome)) return;
      observador.disconnect();
      memoria.vistos.add(nome);
      animacoes.forEach((a) => a.finish());
    };
    window.addEventListener('beforeprint', imprimir);
    return () => {
      observador.disconnect();
      window.removeEventListener('beforeprint', imprimir);
      if (!memoria.vistos.has(nome)) animacoes.forEach((a) => a.cancel());
    };
    // `preparar` só lê o DOM: não precisa refazer nada quando muda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, nome, pronto, chave]);
}

/** Barras das categorias: crescem ao aparecer e, depois, vão do tamanho anterior ao novo. */
export function useBarras(lista: RefObject<HTMLElement | null>, partes: Map<string, number>) {
  const chave = JSON.stringify([...partes]);
  useLayoutEffect(() => {
    const [antes, agora] = [memoria.barras, new Map<string, number>(JSON.parse(chave))];
    memoria.barras = agora;
    if (!antes || !memoria.vistos.has('barras') || !podeAnimar()) return;
    lista.current?.querySelectorAll<HTMLElement>('[data-barra]').forEach((b) => {
      const [de, para] = [antes.get(b.dataset.barra!), agora.get(b.dataset.barra!)];
      // Larguras em px: a barra tem um mínimo, e a escala pela proporção passaria da borda do cartão.
      const [largura, cheia] = [b.offsetWidth, b.parentElement!.offsetWidth];
      if (de && para && de !== para && largura) animar(b, deLado(Math.min(cheia, de * cheia * interromper(b)) / largura), 500);
    });
  }, [lista, chave]);
  useAoAparecer(lista, 'barras', partes.size > 0, chave, (el) => [...el.querySelectorAll('[data-barra]')].map((b, i) => animar(b, deLado(0), 600, i * 90)));
}

/** "Seu mês, dia a dia": a linha se desenha, as colunas sobem e, depois das duas, aparece o resto. */
export function usePainel(area: RefObject<HTMLElement | null>, pronto: boolean, chave: string) {
  useAoAparecer(area, 'painel', pronto, chave, (el) => {
    const linha = [...el.querySelectorAll('[data-parte="saldo"]')].map((l) =>
      // Um pouco além do fim: a ponta redonda da linha não aparece antes da hora.
      animar(l, [{ strokeDasharray: '1 2', strokeDashoffset: 1.02 }, { strokeDasharray: '1 2', strokeDashoffset: 0 }], 900),
    );
    const colunas = [...el.querySelectorAll('[data-coluna]')];
    const primeiro = Number(colunas[0]?.getAttribute('data-coluna') ?? 1);
    const esperas = colunas.map((c) => (Number(c.getAttribute('data-coluna')) - primeiro) * 20);
    const sobem = colunas.map((c, i) => animar(c, [{ transform: 'scaleY(0)' }, { transform: 'none' }], 500, esperas[i]));
    const depois = Math.max(900, 500 + (esperas.at(-1) ?? 0));
    const resto = [...el.querySelectorAll('[data-depois]')].map((e) => animar(e, [{ opacity: 0 }, { opacity: getComputedStyle(e).opacity }], 300, depois));
    return [...linha, ...sobem, ...resto];
  });
}

const daEsquerda = (el: Element) => animar(el, [{ opacity: 0, transform: 'translateX(-16px)' }, { opacity: 1, transform: 'none' }], 500);

/** Em Lançamentos, a linha recém-salva chega da esquerda, uma vez: voltar à tela não repete. */
export function useLinhaSalva(cartao: RefObject<HTMLElement | null>, id: string | null) {
  const mostrada = useRef(id);
  useLayoutEffect(() => {
    if (!id || mostrada.current === id) return;
    mostrada.current = id;
    const linha = [...(cartao.current?.querySelectorAll<HTMLElement>('[data-id]') ?? [])].find((l) => l.dataset.id === id);
    if (linha && podeAnimar()) daEsquerda(linha);
  }, [cartao, id]);
}

/**
 * Em Ajustes, o formulário que abre no lugar surge de 8px abaixo e leva o foco a `campo`, uma vez. O Next refaz os
 * efeitos quando a tela volta: sem a memória, voltar com ele aberto roubaria o foco e rolaria a página.
 */
export function useAbrirNoLugar(form: RefObject<HTMLElement | null>, campo: RefObject<HTMLElement | null>) {
  const surgiu = useRef(false);
  const focou = useRef(false);
  useLayoutEffect(() => {
    if (surgiu.current) return;
    surgiu.current = true;
    if (form.current && podeAnimar()) animar(form.current, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 200);
  }, [form]);
  useEffect(() => {
    if (focou.current) return;
    focou.current = true;
    campo.current?.focus();
  }, [campo]);
}

/** O formulário de Lançamentos avisa o que a pessoa registrou. CSV, exemplo e Desfazer não passam por aqui. */
export const anotarRegistro = (id: string) => void memoria.registrados.push(id);

/** Removido, ele deixa de contar; se voltar pelo Desfazer, também não anima. */
export const esquecerRegistro = (id: string) => void (memoria.registrados = memoria.registrados.filter((r) => r !== id));

/** De 1 a 3 lançamentos registrados: as linhas deles chegam da esquerda na volta ao Início. */
export function useLinhasNovas(cartao: RefObject<HTMLElement | null>, ids: string[]) {
  const chave = JSON.stringify(ids);
  useLayoutEffect(() => {
    const novos = memoria.registrados;
    memoria.registrados = [];
    // Na entrada, o cartão inteiro já aparece.
    if (!memoria.entrou || novos.length < 1 || novos.length > 3 || !podeAnimar()) return;
    cartao.current?.querySelectorAll<HTMLElement>('[data-lancamento]').forEach((l) => {
      if (novos.includes(l.dataset.lancamento!)) daEsquerda(l);
    });
  }, [cartao, chave]);
}

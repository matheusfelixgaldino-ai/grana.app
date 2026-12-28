import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { CHAVE_TEMA, COR_DA_BARRA, SCRIPT_TEMA } from '@/lib/tema/config';
import { escolherTema, useEscolhaTema, useTemaEmUso } from '@/lib/tema/useTema';

const raiz = document.documentElement;
const barra = () => document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content;
const rodar = () => new Function(SCRIPT_TEMA)();
const botao = document.createElement('button');

/** Aparelho no escuro ou no claro, que pode mudar no meio. */
function aparelho(escuro: boolean) {
  const ouvintes = new Set<() => void>();
  const midia = { matches: escuro, addEventListener: (_: string, f: () => void) => ouvintes.add(f), removeEventListener: (_: string, f: () => void) => ouvintes.delete(f) };
  vi.stubGlobal('matchMedia', (q: string) => (q.includes('color-scheme') ? midia : { matches: false, addEventListener() {}, removeEventListener() {} }));
  return (novo: boolean) => {
    midia.matches = novo;
    ouvintes.forEach((f) => f());
  };
}

beforeEach(() => void aparelho(false));
afterEach(() => {
  raiz.removeAttribute('data-tema');
  document.head.innerHTML = '';
  delete (document as Partial<Document>).startViewTransition;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('script antes da pintura', () => {
  it('sem escolha, não marca nada: segue o aparelho', () => {
    rodar();
    expect(raiz).not.toHaveAttribute('data-tema');
    expect(barra()).toBeUndefined();
  });
  it.each(['claro', 'escuro'] as const)('com "%s" escolhido, marca o <html> e a cor da barra', (tema) => {
    localStorage.setItem(CHAVE_TEMA, tema);
    rodar();
    expect(raiz).toHaveAttribute('data-tema', tema);
    expect(barra()).toBe(COR_DA_BARRA[tema]);
  });
  it.each(['roxo', '', 'toString', '{}'])('ignora um valor estranho (%s)', (valor) => {
    localStorage.setItem(CHAVE_TEMA, valor);
    rodar();
    expect(raiz).not.toHaveAttribute('data-tema');
  });
  it('armazenamento bloqueado não quebra', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('SecurityError'); });
    expect(rodar).not.toThrow();
  });
  it('as cores da barra são o --fundo de cada tema', () => {
    const fundos = [...readFileSync('src/app/globals.css', 'utf8').matchAll(/--fundo: (#\w+);/g)].map((m) => m[1]);
    expect(fundos).toEqual([COR_DA_BARRA.claro, COR_DA_BARRA.escuro, COR_DA_BARRA.escuro]);
  });
});

describe('escolherTema', () => {
  const usar = () => renderHook(() => ({ escolha: useEscolhaTema(), emUso: useTemaEmUso() }));

  it('sem escolha, acompanha o aparelho; com escolha, não', () => {
    const mudar = aparelho(false);
    const { result } = usar();
    expect(result.current).toEqual({ escolha: null, emUso: 'claro' });
    act(() => mudar(true));
    expect(result.current).toEqual({ escolha: null, emUso: 'escuro' });
    act(() => escolherTema('claro', botao));
    expect(result.current).toEqual({ escolha: 'claro', emUso: 'claro' });
  });

  it('grava só a própria chave, e "igual ao aparelho" a apaga', () => {
    localStorage.setItem('grana:v1', 'meus dados');
    act(() => escolherTema('escuro', botao));
    expect(localStorage.getItem(CHAVE_TEMA)).toBe('escuro');
    expect(barra()).toBe(COR_DA_BARRA.escuro);
    act(() => escolherTema(null, botao));
    expect(localStorage.getItem(CHAVE_TEMA)).toBeNull();
    expect(raiz).not.toHaveAttribute('data-tema');
    expect(barra()).toBeUndefined();
    expect(localStorage.getItem('grana:v1')).toBe('meus dados');
  });

  it('armazenamento bloqueado: vale até fechar a página', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
    const { result } = usar();
    act(() => escolherTema('escuro', botao));
    expect(result.current).toEqual({ escolha: 'escuro', emUso: 'escuro' });
  });

  it('acompanha a troca feita em outra aba', () => {
    const { result } = usar();
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: CHAVE_TEMA, newValue: 'escuro' })));
    expect(result.current.escolha).toBe('escuro');
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: 'grana:v1', newValue: null })));
    expect(result.current.escolha).toBe('escuro');
  });

  it('toques seguidos, com o navegador chamando a troca depois: fica o último', () => {
    const trocas: (() => void)[] = [];
    const nunca = { skipTransition() {}, ready: Promise.reject(), finished: Promise.resolve(), updateCallbackDone: Promise.resolve() };
    nunca.ready.catch(() => {});
    document.startViewTransition = ((f: () => void) => { trocas.push(f); return nunca; }) as unknown as typeof document.startViewTransition;
    const { result } = usar();
    escolherTema('escuro', botao);
    escolherTema('claro', botao);
    escolherTema('escuro', botao);
    escolherTema('claro', botao);
    act(() => trocas.forEach((f) => f()));
    expect(result.current).toEqual({ escolha: 'claro', emUso: 'claro' });
    expect(localStorage.getItem(CHAVE_TEMA)).toBe('claro');
    // Já terminou: a próxima troca começa do zero.
    escolherTema('escuro', botao);
    act(() => trocas.at(-1)!());
    expect(result.current.emUso).toBe('escuro');
  });
});

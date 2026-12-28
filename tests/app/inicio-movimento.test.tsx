import { act, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Inicio from '@/app/(app)/page';
import { useGrana } from '@/lib/dados/store';
import { anotarRegistro, esquecer, esquecerRegistro } from '@/lib/movimento/inicio';
import type { Lancamento } from '@/lib/folego/tipos';
import { renderNoApp as render } from '../helpers/render';
import { AJUSTE, congelarHoje, gastos, HOJE, semear } from '../helpers/dados';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

/** O jsdom não anima: guarda o alvo de cada animação pedida e deixa o teste terminar as do número. */
let alvos: HTMLElement[];
let terminar: (() => void)[];
let reduzido: boolean;

beforeEach(() => {
  congelarHoje();
  esquecer();
  [alvos, terminar, reduzido] = [[], [], false];
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduced-motion') && reduzido, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal('DOMMatrix', class { m42 = 0; });
  Range.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, width: 10, height: 20 }) as DOMRect;
  Element.prototype.animate = function (this: HTMLElement) {
    alvos.push(this);
    return { finished: new Promise<void>((ok) => terminar.push(ok)), pause() {}, play() {}, cancel() {} } as unknown as Animation;
  };
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(Element.prototype, 'animate');
  Reflect.deleteProperty(Range.prototype, 'getBoundingClientRect');
});

const gasto = (id: string, valor: number): Lancamento => ({ id, tipo: 'gasto', valor, data: HOJE, descricao: id, criadoEm: `${HOJE}T10:00:00-03:00` });
const registrar = (...ls: Lancamento[]) => act(() => useGrana.setState((s) => ({ lancamentos: [...s.lancamentos, ...ls] })));
const camadas = () => document.querySelectorAll('[data-parte="rolagem"]');
const numero = () => screen.getByTestId('numero-valor');
const linhas = () => alvos.filter((a) => a.dataset.lancamento).map((a) => a.dataset.lancamento);

it('a entrada acontece uma vez por carregamento; voltar ao Início não anima nada', () => {
  semear({ ajuste: AJUSTE, lancamentos: gastos(30000, 10) });
  const { unmount } = render(<Inicio />);
  expect(alvos.length).toBeGreaterThan(5);
  unmount();
  alvos.length = 0;
  render(<Inicio />);
  expect(alvos).toEqual([]);
  expect(camadas()).toHaveLength(0);
});

it('durante a rolagem o texto e a frase do leitor já são os finais; ao terminar, a camada sai', async () => {
  semear({ ajuste: AJUSTE });
  const { container } = render(<Inicio />);
  expect(numero()).toHaveTextContent('R$125,00');
  expect(screen.getByText('Você pode gastar hoje 125 reais por dia')).toBeInTheDocument();
  expect(camadas()).toHaveLength(1);
  expect(camadas()[0].closest('[aria-hidden="true"]')).not.toBeNull();
  expect(await axe(container)).toHaveNoViolations();
  await act(async () => terminar.forEach((t) => t()));
  expect(camadas()).toHaveLength(0);
  expect(numero().style.opacity).toBe('');
});

it('o valor muda no meio: sobra uma camada só e, no fim, só o texto novo', async () => {
  semear({ ajuste: AJUSTE });
  render(<Inicio />);
  registrar(gasto('a', 1000));
  registrar(gasto('b', 1000));
  expect(camadas()).toHaveLength(1);
  const final = numero().textContent;
  await act(async () => terminar.forEach((t) => t()));
  expect(camadas()).toHaveLength(0);
  expect(numero()).toHaveTextContent(final!);
  expect(final).not.toBe('R$125,00');
});

it('de 1 a 3 registros chegam da esquerda; 4, ou lançamento que não veio do formulário, não', () => {
  semear({ ajuste: AJUSTE, lancamentos: gastos(30000, 10) });
  const volta = (novos: Lancamento[], peloFormulario = true) => {
    alvos.length = 0;
    if (peloFormulario) novos.forEach((l) => anotarRegistro(l.id));
    registrar(...novos);
    const { unmount } = render(<Inicio />);
    const chegaram = linhas();
    unmount();
    return chegaram;
  };
  expect(volta([gasto('entrada', 100)])).toEqual([]);
  expect(volta([gasto('um', 100)])).toEqual(['um']);
  expect(volta([gasto('csv', 100)], false)).toEqual([]);
  ['r1', 'r2', 'r3', 'r4'].forEach(anotarRegistro);
  ['r1', 'r2'].forEach(esquecerRegistro);
  expect(volta([gasto('r3', 100), gasto('r4', 100)], false).sort()).toEqual(['r3', 'r4']);
  expect(volta(['q1', 'q2', 'q3', 'q4'].map((id) => gasto(id, 100)))).toEqual([]);
});

it('a régua também cresce quando sai do zero', () => {
  semear({ ajuste: { ...AJUSTE, valor: 1000 }, lancamentos: [gasto('g', 5000), ...gastos(30000, 10)] });
  render(<Inicio />);
  alvos.length = 0;
  registrar({ ...gasto('salario', 500000), tipo: 'entrada' });
  expect(alvos.filter((a) => a.dataset.parte === 'preenchimento')).toHaveLength(1);
});

it('dado novo antes de o painel ser visto: todas as barras voltam a esperar juntas', () => {
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
  semear({ ajuste: AJUSTE, lancamentos: gastos(30000, 10) });
  render(<Inicio />);
  alvos.length = 0;
  registrar({ ...gasto('m', 1000), categoriaId: 'mercado' });
  const barras = [...document.querySelectorAll('[data-barra]')];
  expect(barras.length).toBeGreaterThan(1);
  expect(alvos.filter((a) => a.dataset.barra)).toEqual(barras);
});

it('com movimento reduzido, tudo aparece pronto', () => {
  reduzido = true;
  semear({ ajuste: AJUSTE, lancamentos: gastos(30000, 10) });
  render(<Inicio />);
  registrar(gasto('a', 1000));
  expect(alvos).toEqual([]);
  expect(camadas()).toHaveLength(0);
});

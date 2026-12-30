import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Lancamentos from '@/app/(app)/lancamentos/page';
import { AvisoGravacao } from '@/components/AvisoGravacao';
import { useGrana } from '@/lib/dados/store';
import { AJUSTE, congelarHoje, semear } from '../helpers/dados';
import { renderNoApp as render } from '../helpers/render';

let busca = new URLSearchParams();
vi.mock('next/navigation', () => ({ useSearchParams: () => busca }));

const AVISO = 'Não deu para salvar neste aparelho. Se você fechar o app agora, perde as últimas mudanças.';
const gravado = () => JSON.parse(localStorage.getItem('grana:v1')!).state;
const encher = () =>
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('cheio', 'QuotaExceededError');
  });

beforeEach(() => {
  busca = new URLSearchParams();
  congelarHoje();
  semear({ ajuste: AJUSTE });
});
afterEach(() => {
  vi.restoreAllMocks();
  // Uma gravação que dá certo: o próximo teste começa sem falha.
  act(() => useGrana.setState({}));
  vi.useRealTimers();
});

const tela = () => (
  <>
    <AvisoGravacao />
    <Lancamentos />
  </>
);
async function registrar(valor: string, descricao: string) {
  await userEvent.type(screen.getByLabelText('Valor'), valor);
  await userEvent.type(screen.getByLabelText('Descrição'), descricao);
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
}

it('sem falha, não há aviso', async () => {
  render(tela());
  await registrar('10', 'Pão');
  expect(screen.getByRole('alert')).toBeEmptyDOMElement();
  expect(screen.queryByRole('button', { name: 'Tentar de novo' })).not.toBeInTheDocument();
  expect(screen.getByText(/^Lançamento salvo/)).toBeInTheDocument();
});

it('a gravação falha: avisa, mantém o lançamento na tela e não diz que salvou', async () => {
  const { container } = render(tela());
  encher();
  await registrar('10', 'Pão');
  expect(screen.getByRole('alert')).toHaveTextContent(AVISO);
  expect(screen.getByRole('button', { name: /^Editar Pão/ })).toBeInTheDocument();
  expect(container).not.toHaveTextContent(/(lançamento|entrada) salv|^salvo/i);
  expect(screen.getByText(/^Este lançamento ainda não foi salvo\. Ainda dá para gastar hoje/)).toBeInTheDocument();
  expect(await axe(container)).toHaveNoViolations();
});

it('"Tentar de novo" que falha continua avisando; quando funciona, grava tudo e o aviso some', async () => {
  render(tela());
  const cheio = encher();
  await registrar('10', 'Pão');
  await registrar('20', 'Café');
  await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
  expect(screen.getByRole('alert')).toHaveTextContent(/^Ainda não deu para salvar/);
  expect(gravado().lancamentos).toHaveLength(0);
  cheio.mockRestore();
  await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
  expect(screen.getByRole('alert')).toBeEmptyDOMElement();
  expect(gravado().lancamentos.map((l: { descricao: string }) => l.descricao)).toEqual(['Pão', 'Café']);
  expect(screen.getByText(/^Lançamento salvo/)).toBeInTheDocument();
});

it('a próxima mudança que grava também tira o aviso', async () => {
  render(tela());
  const cheio = encher();
  await registrar('10', 'Pão');
  cheio.mockRestore();
  await registrar('20', 'Café');
  expect(screen.getByRole('alert')).toBeEmptyDOMElement();
  expect(gravado().lancamentos).toHaveLength(2);
});

it.each([
  ['registro fora do filtro', 'comida', async () => registrar('10', 'Pão')],
  ['edição que sai de vista', null, async () => {
    await userEvent.click(screen.getByRole('button', { name: /^Editar Antigo/ }));
    const form = screen.getByRole('form', { name: /^Editar/ });
    await userEvent.click(form.querySelector<HTMLInputElement>('input[type="radio"][value="entrada"]') ?? form);
    await userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
  }],
] as const)('nenhuma frase diz que salvou: %s', async (_, filtro, agir) => {
  if (filtro) busca = new URLSearchParams({ categoria: 'lazer' });
  semear({ ajuste: AJUSTE, lancamentos: [{ id: 'a', tipo: 'gasto', valor: 500, data: '2026-12-08', descricao: 'Antigo', criadoEm: '2026-12-08T09:00:00-03:00', categoriaId: 'lazer' }] });
  const { container } = render(tela());
  encher();
  await agir();
  expect(screen.getByRole('alert')).toHaveTextContent(AVISO);
  expect(container).not.toHaveTextContent(/lançamento salvo|entrada salva|salvo em/i);
});

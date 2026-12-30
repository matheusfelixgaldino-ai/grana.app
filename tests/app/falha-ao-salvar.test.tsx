import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Lancamentos from '@/app/(app)/lancamentos/page';
import { SecaoCSV } from '@/components/SecaoCSV';
import { AvisoGravacao } from '@/components/AvisoGravacao';
import { useGrana } from '@/lib/dados/store';
import { AJUSTE, congelarHoje, semear } from '../helpers/dados';
import { gasto, outraAbaGrava } from '../helpers/outra-aba';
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

describe('com o filtro Lazer aberto', () => {
  beforeEach(() => {
    busca = new URLSearchParams({ categoria: 'lazer' });
    semear({ ajuste: AJUSTE, lancamentos: [gasto('a', 'Antigo', { categoriaId: 'lazer' })] });
  });
  async function mudarParaComida() {
    await userEvent.click(screen.getByRole('button', { name: /^Editar Antigo/ }));
    await userEvent.click(within(screen.getByRole('form', { name: /^Editar/ })).getByRole('radio', { name: 'Comida' }));
    await userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
  }

  it('registro fora do filtro: não diz que salvou', async () => {
    render(tela());
    encher();
    await registrar('10', 'Pão');
    expect(screen.getByText(/^O gasto em \S+ ainda não foi salvo\. O histórico está mostrando só Lazer\./)).toBeInTheDocument();
    expect(screen.queryByText(/salvo em/i)).not.toBeInTheDocument();
  });

  it('edição que sai de vista: não diz que salvou, nem depois de ficar com os dados da outra aba', async () => {
    render(tela());
    const cheio = encher();
    await mudarParaComida();
    expect(screen.getByText('O gasto em Comida ainda não foi salvo. O histórico está mostrando só Lazer.')).toBeInTheDocument();
    cheio.mockRestore();
    outraAbaGrava((e) => ({ lancamentos: [...e.lancamentos, gasto('b', 'Outro')] }));
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: 'grana:v1' })));
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    await userEvent.click(screen.getByRole('button', { name: 'Ficar com as da outra aba' }));
    expect(screen.queryByText(/em Comida/)).not.toBeInTheDocument();
  });
});

it('importar CSV sem conseguir gravar: não diz que importou', async () => {
  render(<SecaoCSV />);
  encher();
  await userEvent.upload(screen.getByLabelText('Importar CSV'), new File(['data;tipo;descricao;valor\n2026-12-07;gasto;Lanche;18,90\n'], 'x.csv'));
  await userEvent.click(await screen.findByRole('button', { name: 'Importar 1 lançamento' }));
  expect(screen.getByText('1 lançamento na tela, ainda não salvo neste aparelho')).toBeInTheDocument();
  expect(screen.queryByText(/importado/)).not.toBeInTheDocument();
});

it('sem falha, não há região "Mudanças não salvas" para o leitor de tela', () => {
  render(tela());
  expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
});

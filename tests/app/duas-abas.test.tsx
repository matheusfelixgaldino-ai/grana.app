import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Ajustes from '@/app/(app)/ajustes/page';
import Inicio from '@/app/(app)/page';
import Lancamentos from '@/app/(app)/lancamentos/page';
import { AvisoGravacao } from '@/components/AvisoGravacao';
import { PortaoDados } from '@/components/PortaoDados';
import { useGrana } from '@/lib/dados/store';
import { AJUSTE, ALUGUEL, congelarHoje, semear } from '../helpers/dados';
import { gasto, gravado, outraAbaGrava } from '../helpers/outra-aba';
import { renderNoApp } from '../helpers/render';

let busca = new URLSearchParams();
vi.mock('next/navigation', () => ({ useSearchParams: () => busca }));
const render = (tela: React.ReactElement) =>
  renderNoApp(
    <PortaoDados>
      <AvisoGravacao />
      {tela}
    </PortaoDados>,
  );
const ids = (ls: { id: string }[]) => ls.map((l) => l.id);
const s = () => useGrana.getState();

beforeEach(async () => {
  busca = new URLSearchParams();
  congelarHoje();
  await act(() => useGrana.persist.rehydrate());
  s().apagarTudo();
  semear({ ajuste: AJUSTE, contas: [ALUGUEL], metas: [{ id: 'viagem', nome: 'Viagem', valorMensal: 1000 }], lancamentos: [gasto('a', 'Pão'), gasto('b', 'Café')] });
});
afterEach(() => {
  vi.restoreAllMocks();
  act(() => useGrana.setState({}));
  vi.useRealTimers();
});

describe('os dados das duas abas ficam', () => {
  it('outra aba grava: esta lê, sem regravar', () => {
    render(<Lancamentos />);
    const gravar = vi.spyOn(Storage.prototype, 'setItem');
    outraAbaGrava((e) => ({ lancamentos: [...e.lancamentos, gasto('c', 'Suco')] }));
    expect(screen.getByRole('button', { name: /^Editar Suco/ })).toBeInTheDocument();
    expect(gravar).toHaveBeenCalledTimes(1); // só a gravação da própria outra aba
  });

  it('o que muda aqui antes de o evento chegar soma com o que a outra gravou', () => {
    outraAbaGrava((e) => ({ lancamentos: [...e.lancamentos, gasto('c')] }), { avisar: false });
    s().adicionarLancamento({ tipo: 'gasto', valor: 500, data: '2026-12-08', descricao: 'Daqui' });
    expect(gravado().lancamentos).toHaveLength(4);
    expect(ids(gravado().lancamentos)).toContain('c');
  });

  it('ao voltar a ficar visível, lê o que mudou', () => {
    render(<Lancamentos />);
    outraAbaGrava((e) => ({ lancamentos: [...e.lancamentos, gasto('c', 'Suco')] }), { avisar: false });
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(ids(s().lancamentos)).toContain('c');
  });

  it('chave que a outra aba não gravou volta ao padrão, não fica com a daqui', () => {
    render(<Lancamentos />);
    act(() => useGrana.setState({ demo: true }));
    outraAbaGrava(() => ({ demo: undefined, metas: undefined }));
    expect(s().demo).toBe(false);
    expect(s().metas).toEqual([]);
  });

  it('conteúdo ilegível ou apagado por fora não derruba o que está aqui', () => {
    render(<Lancamentos />);
    for (const texto of ['{quebrado', 'null', '{"state":null,"version":3}']) {
      localStorage.setItem('grana:v1', texto);
      act(() => void window.dispatchEvent(new StorageEvent('storage', { key: 'grana:v1', newValue: texto })));
      expect(ids(s().lancamentos)).toEqual(['a', 'b']);
    }
    localStorage.clear();
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: null })));
    expect(ids(s().lancamentos)).toEqual(['a', 'b']);
  });

  it('outra aba com a versão anterior do formato: migra ao ler', () => {
    render(<Lancamentos />);
    localStorage.setItem('grana:v1', JSON.stringify({ version: 2, state: { ajuste: null, contas: [{ id: 'x', descricao: 'Luz', valor: 100, diaVencimento: 3 }], lancamentos: [], demo: false } }));
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: 'grana:v1' })));
    expect(s().contas).toEqual([{ id: 'x', descricao: 'Luz', valor: 100, diaVencimento: 3, desde: '2026-12' }]);
  });
});

describe('texto digitado e ainda não salvo', () => {
  it('registro e edição seguem como estavam', async () => {
    render(<Lancamentos />);
    await userEvent.type(screen.getByLabelText('Descrição'), 'Açaí');
    await userEvent.click(screen.getByRole('button', { name: /^Editar Pão/ }));
    const form = screen.getByRole('form', { name: /^Editar/ });
    await userEvent.clear(within(form).getByLabelText('Descrição'));
    await userEvent.type(within(form).getByLabelText('Descrição'), 'Pão doce');
    outraAbaGrava((e) => ({ lancamentos: [...e.lancamentos, gasto('c')] }));
    expect(screen.getAllByLabelText('Descrição').map((c) => (c as HTMLInputElement).value).sort()).toEqual(['Açaí', 'Pão doce']);
    expect(within(form).getByLabelText('Descrição')).toHaveFocus();
  });

  describe('edição aberta com o filtro Lazer', () => {
    async function editar() {
      busca = new URLSearchParams({ categoria: 'lazer' });
      act(() => semear({ ajuste: AJUSTE, lancamentos: [gasto('a', 'Pão', { categoriaId: 'lazer' })] }));
      render(<Lancamentos />);
      await userEvent.click(screen.getByRole('button', { name: /^Editar Pão/ }));
      const campo = within(screen.getByRole('form', { name: /^Editar/ })).getByLabelText('Descrição');
      await userEvent.type(campo, ' doce');
      return campo;
    }
    const sem = (chave: string, id: string) => (e: Record<string, unknown>) => ({ [chave]: (e[chave] as { id: string }[]).filter((x) => x.id !== id) });

    it.each<[string, Parameters<typeof outraAbaGrava>[0]]>([
      ['mudou de categoria', () => ({ lancamentos: [gasto('a', 'Pão', { categoriaId: 'comida' })] })],
      ['mudou de data', () => ({ lancamentos: [gasto('a', 'Pão', { categoriaId: 'lazer', data: '2026-12-01' })] })],
      ['ficou além dos que aparecem', () => ({ lancamentos: [gasto('a', 'Pão', { categoriaId: 'lazer', data: '2026-12-01' }), ...Array.from({ length: 30 }, (_, i) => gasto(`n${i}`, 'Novo', { categoriaId: 'lazer' }))] })],
      ['a categoria foi excluída', sem('categorias', 'lazer')],
    ])('%s: o texto e o foco ficam', async (_, mudar) => {
      const campo = await editar();
      outraAbaGrava(mudar);
      expect(campo).toBeInTheDocument();
      expect(campo).toHaveValue('Pão doce');
      expect(campo).toHaveFocus();
      expect(screen.queryByText(/^Este lançamento não existe mais/)).not.toBeInTheDocument();
    });
  });

  it('primeiro saldo com texto digitado: "Ver com dados de exemplo" abre o exemplo', async () => {
    act(() => semear({ ajuste: null, contas: [], metas: [], lancamentos: [] }));
    render(<Inicio />);
    await userEvent.type(screen.getByLabelText('Saldo atual'), '5');
    await userEvent.click(screen.getByRole('button', { name: 'Ver com dados de exemplo' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Seu fôlego' })).toBeInTheDocument();
  });

  it('conta nova em Ajustes segue aberta', async () => {
    render(<Ajustes />);
    await userEvent.click(screen.getByRole('button', { name: 'Nova conta' }));
    await userEvent.type(screen.getByLabelText('Descrição'), 'Luz');
    outraAbaGrava(() => ({ contas: [] }));
    expect(screen.getByLabelText('Descrição')).toHaveValue('Luz');
  });

  it('primeiro saldo: a outra aba informa o saldo e o que foi digitado aqui fica, com a escolha', async () => {
    act(() => semear({ ajuste: null }));
    render(<Inicio />);
    await userEvent.type(screen.getByLabelText('Saldo atual'), '500');
    outraAbaGrava(() => ({ ajuste: AJUSTE }));
    expect(screen.getByLabelText('Saldo atual')).toHaveValue('500');
    expect(screen.getByText('Você já informou um saldo em outra aba ou em Ajustes. Tocar em "Começar" troca aquele por este.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ficar com o saldo já informado' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Seu fôlego' })).toBeInTheDocument();
    expect(s().ajuste).toEqual(AJUSTE);
  });

  it('a categoria escolhida no registro foi excluída na outra aba: vale "Outros"', async () => {
    render(<Lancamentos />);
    await userEvent.type(screen.getByLabelText('Valor'), '10');
    await userEvent.click(screen.getByRole('radio', { name: 'Lazer' }));
    outraAbaGrava((e) => ({ categorias: (e.categorias as { id: string }[]).filter((c) => c.id !== 'lazer') }));
    expect(screen.getByRole('radio', { name: 'Outros' })).toBeChecked();
    expect(screen.getByLabelText('Valor')).toHaveValue('10,00');
  });
});

describe('o item em edição foi removido na outra aba', () => {
  it('lançamento: o formulário fecha, com aviso e foco no título', async () => {
    render(<Lancamentos />);
    await userEvent.click(screen.getByRole('button', { name: /^Editar Pão/ }));
    outraAbaGrava((e) => ({ lancamentos: e.lancamentos.filter((l) => l.id !== 'a') }));
    expect(screen.queryByRole('form', { name: /^Editar/ })).not.toBeInTheDocument();
    expect(screen.getByText('Este lançamento não existe mais. Ele pode ter sido removido em outra aba.')).toHaveAttribute('role', 'status');
    expect(screen.getByRole('heading', { name: 'Histórico' })).toHaveFocus();
  });

  it('lançamento, salvando antes de o evento chegar: não quebra nem traz o item de volta', async () => {
    render(<Lancamentos />);
    await userEvent.click(screen.getByRole('button', { name: /^Editar Pão/ }));
    outraAbaGrava((e) => ({ lancamentos: e.lancamentos.filter((l) => l.id !== 'a') }), { avisar: false });
    await userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(screen.getByText(/^Este lançamento não existe mais/)).toBeInTheDocument();
    expect(ids(gravado().lancamentos)).toEqual(['b']);
  });

  it.each([
    ['conta', 'Editar Aluguel', 'contas', 'Esta conta não existe mais. Ela pode ter sido excluída em outra aba.', 'Nova conta'],
    ['meta', 'Editar Viagem', 'metas', 'Esta meta não existe mais. Ela pode ter sido excluída em outra aba.', 'Nova meta'],
    ['categoria', 'Editar Lazer', 'categorias', 'Esta categoria não existe mais. Ela pode ter sido excluída em outra aba.', 'Nova categoria'],
  ])('%s em Ajustes: fecha, avisa e devolve o foco à seção', async (_, editar, chave, texto, nova) => {
    render(<Ajustes />);
    await userEvent.click(screen.getByRole('button', { name: editar }));
    outraAbaGrava((e) => ({ [chave]: (e[chave] as { nome?: string; descricao?: string }[]).filter((x) => !editar.endsWith(x.nome ?? x.descricao!)) }));
    expect(screen.getByText(texto)).toHaveAttribute('role', 'status');
    expect(screen.getByRole('button', { name: nova })).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: nova }));
    expect(screen.queryByText(texto)).not.toBeInTheDocument();
  });

  it.each([
    ['conta', 'Editar Aluguel', 'contas'],
    ['meta', 'Editar Viagem', 'metas'],
    ['categoria', 'Editar Lazer', 'categorias'],
  ])('%s, salvando antes de o evento chegar: avisa, em vez de fechar como se tivesse salvado', async (nome, editar, chave) => {
    render(<Ajustes />);
    await userEvent.click(screen.getByRole('button', { name: editar }));
    outraAbaGrava((e) => ({ [chave]: (e[chave] as { nome?: string; descricao?: string }[]).filter((x) => !editar.endsWith(x.nome ?? x.descricao!)) }), { avisar: false });
    await userEvent.click(screen.getByRole('button', { name: `Salvar ${nome}` }));
    expect(screen.getByText(new RegExp(`^Esta ${nome} não existe mais`))).toBeInTheDocument();
  });

  it('excluir aqui mesmo não mostra o aviso de outra aba', async () => {
    render(<Ajustes />);
    await userEvent.click(screen.getByRole('button', { name: 'Editar Aluguel' }));
    await userEvent.click(screen.getByRole('button', { name: 'Excluir conta' }));
    expect(screen.queryByText(/não existe mais/)).not.toBeInTheDocument();
  });

  it('categoria do orçamento aberto: volta a todos os lançamentos, com aviso', async () => {
    busca = new URLSearchParams({ categoria: 'lazer' });
    render(<Lancamentos />);
    await userEvent.click(screen.getByRole('button', { name: 'Definir orçamento' }));
    outraAbaGrava((e) => ({ categorias: (e.categorias as { id: string }[]).filter((c) => c.id !== 'lazer') }));
    expect(screen.getByText('Esta categoria não existe mais. Ela pode ter sido excluída em outra aba.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Editar Pão/ })).toBeInTheDocument();
  });
});

describe('esta aba não consegue gravar e a outra grava', () => {
  const CONFLITO = /^Outra aba salvou mudanças, e as desta aba ainda não foram salvas\./;
  function falharAqui() {
    const original = Storage.prototype.setItem;
    const falha = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('cheio', 'QuotaExceededError');
    });
    act(() => s().adicionarLancamento({ tipo: 'gasto', valor: 500, data: '2026-12-08', descricao: 'Só daqui' }));
    falha.mockImplementation(original);
    falha.mockRestore();
  }
  const descricoes = () => gravado().lancamentos.map((l) => (l as unknown as { descricao: string }).descricao);

  it('nada é trocado sozinho, nem por outra ação: a pessoa escolhe', () => {
    render(<Lancamentos />);
    falharAqui();
    outraAbaGrava((e) => ({ lancamentos: [...e.lancamentos, gasto('c', 'Da outra')] }));
    expect(screen.getByRole('alert')).toHaveTextContent(CONFLITO);
    expect(screen.getByRole('button', { name: /^Editar Só daqui/ })).toBeInTheDocument();
    act(() => s().adicionarLancamento({ tipo: 'gasto', valor: 500, data: '2026-12-08', descricao: 'Mais um' }));
    expect(descricoes()).toEqual(['Pão', 'Café', 'Da outra']);
    expect(screen.getByRole('alert')).toHaveTextContent(CONFLITO);
  });

  it('"Tentar de novo" antes de o evento chegar não apaga o que a outra salvou', async () => {
    render(<Lancamentos />);
    falharAqui();
    outraAbaGrava((e) => ({ lancamentos: [...e.lancamentos, gasto('c', 'Da outra')] }), { avisar: false });
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(descricoes()).toContain('Da outra');
    expect(screen.getByRole('alert')).toHaveTextContent(CONFLITO);
  });

  it.each([
    ['Ficar com as desta aba', ['Pão', 'Café', 'Só daqui']],
    ['Ficar com as da outra aba', ['Pão', 'Café', 'Da outra']],
  ])('%s', async (botao, esperado) => {
    render(<Lancamentos />);
    falharAqui();
    outraAbaGrava((e) => ({ lancamentos: [...e.lancamentos, gasto('c', 'Da outra')] }));
    await userEvent.click(screen.getByRole('button', { name: botao }));
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
    expect(descricoes()).toEqual(esperado);
    expect(s().lancamentos.map((l) => l.descricao)).toEqual(esperado);
  });
});

it('conflito que se desfaz (a outra aba voltou atrás): escolher a outra nunca grava as daqui', async () => {
  render(<Lancamentos />);
  const original = localStorage.getItem('grana:v1')!;
  const falha = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('cheio', 'QuotaExceededError');
  });
  act(() => s().adicionarLancamento({ tipo: 'gasto', valor: 500, data: '2026-12-08', descricao: 'Só daqui' }));
  falha.mockRestore();
  outraAbaGrava((e) => ({ lancamentos: [...e.lancamentos, gasto('c')] }));
  localStorage.setItem('grana:v1', original);
  await userEvent.click(screen.getByRole('button', { name: 'Ficar com as da outra aba' }));
  expect(localStorage.getItem('grana:v1')).toBe(original);
  expect(ids(s().lancamentos)).toEqual(['a', 'b']);
});

it('conta e meta já quitadas na outra aba não são pagas duas vezes', () => {
  render(<Inicio />);
  outraAbaGrava((e) => ({ lancamentos: [...e.lancamentos, gasto('p', 'Aluguel', { contaFixaId: 'aluguel', mesConta: '2026-12' }), gasto('g', 'Guardar', { metaId: 'viagem' })] }), { avisar: false });
  // Sem mover o foco: a janela ainda não releu os dados.
  act(() => {
    const [pagar, guardar] = [screen.getByRole('button', { name: /Marcar como paga/ }), screen.getByRole('button', { name: /Marcar como guardad/ })];
    pagar.click();
    guardar.click();
  });
  expect(s().lancamentos).toHaveLength(4);
});

it('CSV conferido aqui e já importado na outra aba: não entra em dobro', async () => {
  render(<Ajustes />);
  await userEvent.upload(screen.getByLabelText('Importar CSV'), new File(['data;tipo;descricao;valor\n2026-12-07;gasto;Lanche;18,90\n'], 'x.csv'));
  await screen.findByRole('button', { name: 'Importar 1 lançamento' });
  outraAbaGrava((e) => ({ lancamentos: [...e.lancamentos, gasto('csv', 'Lanche', { valor: 1890, data: '2026-12-07', foraDoSaldo: true })] }), { avisar: false });
  await userEvent.click(screen.getByRole('button', { name: 'Importar 1 lançamento' }));
  expect(gravado().lancamentos).toHaveLength(3);
});

it('dados ilegíveis aqui e outra aba grava dados bons: o app abre', async () => {
  const bons = localStorage.getItem('grana:v1')!;
  localStorage.setItem('grana:v1', '{quebrado');
  await act(() => useGrana.persist.rehydrate());
  render(<p>conteúdo</p>);
  expect(screen.queryByText('conteúdo')).not.toBeInTheDocument();
  localStorage.setItem('grana:v1', bons);
  await act(async () => void window.dispatchEvent(new StorageEvent('storage', { key: 'grana:v1' })));
  expect(screen.getByText('conteúdo')).toBeInTheDocument();
});

import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Ajustes from '@/app/(app)/ajustes/page';
import { AvisoGravacao } from '@/components/AvisoGravacao';
import { PortaoDados } from '@/components/PortaoDados';
import { LIMITE_COPIA_BYTES, montarCopia, type DadosCopia } from '@/lib/dados/copia';
import { useGrana } from '@/lib/dados/store';
import { CATEGORIAS_INICIAIS } from '@/lib/categorias/catalogo';
import { AJUSTE, ALUGUEL, congelarHoje, semear } from '../helpers/dados';
import { gasto, gravado, outraAbaGrava } from '../helpers/outra-aba';
import { renderNoApp } from '../helpers/render';

const s = () => useGrana.getState();
const ids = () => s().lancamentos.map((l) => l.id);
const DA_COPIA: DadosCopia = {
  ajuste: { valor: 123456, definidoEm: '2026-11-01T10:00:00.000Z' },
  contas: [ALUGUEL, { ...ALUGUEL, id: 'luz', descricao: 'Luz' }, { ...ALUGUEL, id: 'net', descricao: 'Internet' }],
  metas: [{ id: 'viagem', nome: 'Viagem', valorMensal: 1000 }],
  lancamentos: [gasto('x', 'Da cópia'), gasto('y', 'Da cópia 2')],
  categorias: CATEGORIAS_INICIAIS.map((c) => (c.id === 'comida' ? { ...c, orcamento: 40000 } : c)),
};
const arquivo = (texto = montarCopia(DA_COPIA, new Date('2026-11-20T12:00:00-03:00')), nome = 'grana-copia-2026-11-20.json') =>
  new File([texto], nome, { type: 'application/json' });
const secao = () => screen.getByRole('region', { name: 'Cópia de segurança' });
const escolher = async (f = arquivo()) => {
  await userEvent.upload(within(secao()).getByLabelText('Restaurar cópia'), f);
};
const abrir = () =>
  renderNoApp(
    <PortaoDados>
      <AvisoGravacao />
      <Ajustes />
    </PortaoDados>,
  );

/** O Blob do jsdom não tem text(). */
const ler = (b: Blob) =>
  new Promise<string>((resolve) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(leitor.result as string);
    leitor.readAsText(b);
  });
const baixados: { nome: string; texto: Promise<string> }[] = [];
beforeEach(async () => {
  congelarHoje();
  baixados.length = 0;
  let blob: Blob;
  URL.createObjectURL = vi.fn((b: Blob) => ((blob = b), 'blob:x'));
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    baixados.push({ nome: this.download, texto: ler(blob) });
  });
  await act(() => useGrana.persist.rehydrate());
  act(() => s().apagarTudo());
  semear({ ajuste: AJUSTE, contas: [ALUGUEL], lancamentos: [gasto('a', 'Daqui')] });
});
afterEach(() => {
  vi.restoreAllMocks();
  act(() => useGrana.setState({}));
  vi.useRealTimers();
});

it('diz o que vai no arquivo, que ele mostra os gastos, e separa do CSV', async () => {
  const { container } = abrir();
  expect(within(secao()).getByText(/saldo, contas, metas, lançamentos, categorias e orçamentos/)).toBeInTheDocument();
  expect(within(secao()).getByText('O arquivo mostra seus gastos: guarde num lugar seguro.')).toBeInTheDocument();
  expect(within(screen.getByRole('region', { name: 'Planilha (CSV)' })).getByText(/Não é uma cópia de segurança/)).toBeInTheDocument();
  expect(await axe(container)).toHaveNoViolations();
});

it('baixar: arquivo com tudo o que está aqui', async () => {
  abrir();
  await userEvent.click(screen.getByRole('button', { name: 'Baixar cópia' }));
  expect(baixados[0].nome).toBe('grana-copia-2026-12-08.json');
  const copia = JSON.parse(await baixados[0].texto);
  expect(copia.dados).toEqual({ ajuste: s().ajuste, contas: s().contas, metas: s().metas, lancamentos: s().lancamentos, categorias: s().categorias });
  expect(screen.getByText('Cópia pronta. Procure grana-copia-2026-12-08.json nos seus downloads.')).toHaveAttribute('role', 'status');
});

describe('restaurar', () => {
  it('nada muda antes de confirmar; mostra a data e o que há na cópia e aqui', async () => {
    const { container } = abrir();
    const antes = localStorage.getItem('grana:v1');
    await escolher();
    expect(await screen.findByRole('heading', { name: 'Restaurar a cópia de 20/11/2026?' })).toHaveFocus();
    const lista = (nome: string) => within(screen.getByRole('list', { name: nome })).getAllByRole('listitem').map((li) => li.textContent);
    expect(lista('Na cópia')).toEqual(['2 lançamentos', '3 contas fixas', '1 meta', '1 orçamento', 'Saldo informado: R$\u00a01.234,56']);
    expect(lista('Aqui, hoje')).toEqual(['1 lançamento', '1 conta fixa', 'Saldo informado: R$\u00a03.000,00']);
    expect(screen.getByText('A cópia substitui tudo o que está aqui, sem juntar.')).toBeInTheDocument();
    expect(localStorage.getItem('grana:v1')).toBe(antes);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('cancelar não muda nada e devolve o foco', async () => {
    abrir();
    const antes = localStorage.getItem('grana:v1');
    await escolher();
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }));
    expect(localStorage.getItem('grana:v1')).toBe(antes);
    expect(screen.queryByRole('heading', { name: /^Restaurar a cópia/ })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Restaurar cópia')).toHaveFocus();
  });

  it('oferece baixar o que está aqui, sem sair da etapa', async () => {
    abrir();
    await escolher();
    await userEvent.click(await screen.findByRole('button', { name: 'Baixar cópia do que está aqui' }));
    expect(JSON.parse(await baixados[0].texto).dados.lancamentos).toEqual([gasto('a', 'Daqui')]);
    expect(screen.getByRole('button', { name: 'Restaurar esta cópia' })).toBeInTheDocument();
  });

  it('confirmar troca tudo; "Desfazer" volta exatamente ao que era', async () => {
    abrir();
    const antes = gravado();
    await escolher();
    await userEvent.click(await screen.findByRole('button', { name: 'Restaurar esta cópia' }));
    expect(gravado()).toMatchObject({ ...DA_COPIA, demo: false, origemExemplo: null });
    expect(screen.getByText('Cópia de 20/11/2026 restaurada.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(gravado()).toEqual(antes);
    expect(screen.getByText('Restauração desfeita. Está tudo como antes.')).toHaveFocus();
  });

  it.each([true, false])('outra aba muda os dados depois: o Desfazer não apaga a mudança dela (evento chegou: %s)', async (avisar) => {
    abrir();
    await escolher();
    await userEvent.click(await screen.findByRole('button', { name: 'Restaurar esta cópia' }));
    outraAbaGrava((e) => ({ lancamentos: [...e.lancamentos, gasto('novo')] }), { avisar });
    if (!avisar) await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(screen.queryByRole('button', { name: 'Desfazer' })).not.toBeInTheDocument();
    expect(screen.getByText('Os dados mudaram depois disso, então não dá mais para desfazer.')).toBeInTheDocument();
    expect(gravado().lancamentos.map((l) => l.id)).toEqual(['x', 'y', 'novo']);
  });

  it('fecha o "Desfazer" de antes: ele traria um item antigo para os dados restaurados', async () => {
    abrir();
    await userEvent.click(screen.getByRole('button', { name: 'Editar Aluguel' }));
    await userEvent.click(screen.getByRole('button', { name: 'Excluir conta' }));
    await escolher();
    await userEvent.click(await screen.findByRole('button', { name: 'Restaurar esta cópia' }));
    expect(screen.queryByText('"Aluguel" excluída')).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Desfazer' })).toHaveLength(1);
  });

  it('sem conseguir gravar: diz que ainda não foi salva', async () => {
    abrir();
    await escolher();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('cheio', 'QuotaExceededError');
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Restaurar esta cópia' }));
    expect(screen.getByText('A cópia de 20/11/2026 está na tela, mas ainda não foi salva neste aparelho.')).toBeInTheDocument();
    expect(screen.queryByText(/restaurada/)).not.toBeInTheDocument();
    vi.restoreAllMocks();
    outraAbaGrava((e) => ({ lancamentos: [...e.lancamentos, gasto('b')] }));
    await userEvent.click(screen.getByRole('button', { name: 'Ficar com as da outra aba' }));
    expect(ids()).toEqual(['a', 'b']);
    expect(screen.queryByText(/restaurada|mudaram depois/)).not.toBeInTheDocument();
  });
});

describe('arquivo recusado: diz o motivo e nada muda', () => {
  const mudado = (mudar: (d: DadosCopia) => void) => {
    const c = JSON.parse(montarCopia(DA_COPIA, new Date()));
    mudar(c.dados);
    return JSON.stringify(c);
  };
  it.each<[string, string, RegExp]>([
    ['JSON quebrado', '{"app":"grana.app"', /incompleto/],
    ['de outro app', '{"app":"outro"}', /não é uma cópia do grana\.app/],
    ['versão mais nova', '{"app":"grana.app","versao":99}', /versão mais nova/],
    ['valor com fração', mudado((d) => (d.lancamentos[0].valor = 1.5)), /centavos inteiros/],
    ['31/02', mudado((d) => (d.lancamentos[0].data = '2026-02-31')), /31\/02\/2026/],
    ['id repetido', mudado((d) => (d.lancamentos[1].id = 'x')), /repetido/],
    ['sem "Outros"', mudado((d) => d.categorias.pop()), /"Outros"/],
    ['grande demais', ' '.repeat(LIMITE_COPIA_BYTES + 1), /grande demais/],
  ])('%s', async (_, texto, esperado) => {
    abrir();
    const antes = localStorage.getItem('grana:v1');
    await escolher(arquivo(texto));
    await waitFor(() => expect(within(secao()).getByRole('alert')).toHaveTextContent(esperado));
    expect(within(secao()).getByRole('alert')).toHaveTextContent(/Nada mudou aqui\.$/);
    expect(screen.queryByRole('button', { name: 'Restaurar esta cópia' })).not.toBeInTheDocument();
    expect(localStorage.getItem('grana:v1')).toBe(antes);
  });
});

describe('com os dados de exemplo abertos', () => {
  beforeEach(() => act(() => s().carregarDemo()));

  it('"Baixar cópia" fica indisponível, com o motivo escrito', async () => {
    abrir();
    const botao = screen.getByRole('button', { name: 'Baixar cópia' });
    expect(botao).toHaveAttribute('aria-disabled', 'true');
    expect(botao).toHaveAccessibleDescription('Dados de exemplo não entram na cópia. Comece com os seus para poder baixar.');
    await userEvent.click(botao);
    expect(baixados).toHaveLength(0);
  });

  it('restaurar encerra o exemplo e avisa do que é da pessoa nele; desfazer volta a ele', async () => {
    act(() => s().adicionarLancamento({ tipo: 'gasto', valor: 100, data: '2026-12-08', descricao: 'Meu' }));
    abrir();
    await escolher();
    const aqui = await screen.findByRole('list', { name: 'Aqui, hoje' });
    expect(aqui).toHaveTextContent('Dados de exemplo');
    expect(aqui).toHaveTextContent('O que é seu nele: 1 lançamento');
    expect(screen.queryByRole('button', { name: 'Baixar cópia do que está aqui' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Restaurar esta cópia' }));
    expect(s()).toMatchObject({ ...DA_COPIA, demo: false, origemExemplo: null });
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(s().demo).toBe(true);
    expect(s().lancamentos.at(-1)!.descricao).toBe('Meu');
  });
});

it('o aviso de falha ao salvar oferece "Baixar cópia", com o que está só na tela', async () => {
  abrir();
  const falha = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('cheio', 'QuotaExceededError');
  });
  act(() => s().adicionarLancamento({ tipo: 'gasto', valor: 100, data: '2026-12-08', descricao: 'Só na tela' }));
  await userEvent.click(within(screen.getByRole('complementary', { name: 'Mudanças não salvas' })).getByRole('button', { name: 'Baixar cópia' }));
  expect(await baixados[0].texto).toContain('Só na tela');
  falha.mockRestore();
});

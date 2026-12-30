import { act, fireEvent, screen, within } from '@testing-library/react';
import { renderNoApp as render } from '../helpers/render';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import Lancamentos from '@/app/(app)/lancamentos/page';
import { useGrana } from '@/lib/dados/store';
import { AJUSTE, congelarHoje, semear } from '../helpers/dados';
import type { Lancamento } from '@/lib/folego/tipos';
import { CATEGORIAS_INICIAIS } from '@/lib/categorias/catalogo';
import { somarDias } from '@/lib/datas';
import { DesfazerProvider } from '@/components/Desfazer';

let busca = new URLSearchParams();
vi.mock('next/navigation', () => ({ useSearchParams: () => busca }));

beforeEach(() => {
  busca = new URLSearchParams();
  congelarHoje();
  semear({ ajuste: AJUSTE });
});
afterEach(() => vi.useRealTimers());

describe('Lançamentos', () => {
  it('virada do dia com o app aberto: a data do formulário vira o novo hoje', () => {
    render(<Lancamentos />);
    act(() => {
      vi.setSystemTime(new Date('2026-12-09T07:00:00-03:00'));
      window.dispatchEvent(new Event('focus'));
    });
    expect(screen.getByLabelText('Data')).toHaveValue('2026-12-09');
  });

  it('virada do dia: data escolhida pela pessoa não é trocada', () => {
    render(<Lancamentos />);
    fireEvent.change(screen.getByLabelText('Data'), { target: { value: '2026-12-01' } });
    act(() => {
      vi.setSystemTime(new Date('2026-12-09T07:00:00-03:00'));
      window.dispatchEvent(new Event('focus'));
    });
    expect(screen.getByLabelText('Data')).toHaveValue('2026-12-01');
  });

  it('formulário com tipo, valor, descrição e data de hoje', async () => {
    const { container } = render(<Lancamentos />);
    expect(screen.getByRole('radio', { name: 'Gasto' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Entrada' })).not.toBeChecked();
    expect(screen.getByLabelText('Data')).toHaveValue('2026-12-08');
    expect(screen.getByText('Nenhum lançamento ainda. Registre o primeiro gasto no formulário e ele aparece aqui.')).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('salva um gasto e lista no dia dele, com sinal e número tabular', async () => {
    render(<Lancamentos />);
    await userEvent.type(screen.getByLabelText('Valor'), '45,90');
    await userEvent.type(screen.getByLabelText('Descrição'), 'Mercado');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    const lista = screen.getByRole('region', { name: 'Histórico' });
    expect(within(lista).getByRole('heading', { level: 3, name: 'Hoje, 08/12' })).toBeInTheDocument();
    const item = within(within(lista).getByRole('list', { name: 'Hoje, 08/12' })).getByRole('listitem');
    expect(within(item).getByText('Mercado')).toBeInTheDocument();
    expect(item).not.toHaveTextContent('08/12');
    const valor = within(item).getByText('−R$ 45,90');
    expect(valor).toHaveClass('valor');
    expect(screen.getByText('Lançamento salvo. Ainda dá para gastar hoje R$ 79,10.')).toHaveAttribute('role', 'status');
    expect(screen.getByLabelText('Valor')).toHaveValue('');
  });

  it.each([
    ['2026-11-03', 'Lançamento salvo em 03/11. Você pode gastar hoje R$ 124,58 por dia.'],
    ['2025-11-30', 'Lançamento salvo em 30/11/2025. Você pode gastar hoje R$ 124,58 por dia.'],
    ['2026-12-08', 'Lançamento salvo. Ainda dá para gastar hoje R$ 115,00.'],
    ['2026-12-20', 'Lançamento salvo em 20/12. O valor fica reservado até lá. Você pode gastar hoje R$ 124,58 por dia.'],
    ['2027-01-05', 'Lançamento salvo em 05/01/2027. Você pode gastar hoje R$ 125,00 por dia.'],
  ])('com a data %s, o aviso diz "%s" e o campo continua nela', async (data, aviso) => {
    render(<Lancamentos />);
    await userEvent.type(screen.getByLabelText('Valor'), '10');
    fireEvent.change(screen.getByLabelText('Data'), { target: { value: data } });
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(screen.getByText(aviso)).toHaveAttribute('role', 'status');
    expect(screen.getByLabelText('Data')).toHaveValue(data);
  });

  it('fora do filtro, o aviso não ganha a data', async () => {
    busca = new URLSearchParams('categoria=comida');
    render(<Lancamentos />);
    await userEvent.type(screen.getByLabelText('Valor'), '10');
    fireEvent.change(screen.getByLabelText('Data'), { target: { value: '2026-11-03' } });
    await userEvent.click(screen.getByRole('radio', { name: 'Mercado' }));
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(screen.getByText('Salvo em Mercado. O histórico está mostrando só Comida. Você pode gastar hoje R$ 124,58 por dia.')).toBeInTheDocument();
  });

  it('entrada aparece com +; lista ordenada por data desc', async () => {
    semear({
      ajuste: AJUSTE,
      lancamentos: [
        { id: 'a', tipo: 'gasto', valor: 1000, data: '2026-12-01', descricao: 'Antigo', criadoEm: AJUSTE.definidoEm },
        { id: 'b', tipo: 'entrada', valor: 50000, data: '2026-12-05', descricao: 'Bico', criadoEm: AJUSTE.definidoEm },
      ],
    });
    render(<Lancamentos />);
    const itens = within(screen.getByRole('region', { name: 'Histórico' })).getAllByRole('listitem');
    expect(itens.map((i) => i.textContent)).toEqual([
      expect.stringContaining('Bico'),
      expect.stringContaining('Antigo'),
    ]);
    expect(within(itens[0]).getByText('+R$ 500,00')).toBeInTheDocument();
  });

  it('valor inválido mostra erro ligado ao campo e não salva', async () => {
    render(<Lancamentos />);
    await userEvent.type(screen.getByLabelText('Valor'), 'abc');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(screen.getByLabelText('Valor')).toHaveAccessibleDescription('Digite um valor, por exemplo 12,50');
    expect(screen.getByLabelText('Valor')).toHaveAttribute('aria-invalid', 'true');
    expect(useGrana.getState().lancamentos).toEqual([]);
  });

  it('remover tira na hora e oferece Desfazer, sem diálogo', async () => {
    const cafe = { id: 'a', tipo: 'gasto' as const, valor: 1000, data: '2026-12-01', descricao: 'Café', criadoEm: AJUSTE.definidoEm };
    semear({ ajuste: AJUSTE, lancamentos: [cafe] });
    const confirmar = vi.spyOn(window, 'confirm');
    render(<Lancamentos />);
    await userEvent.click(screen.getByRole('button', { name: 'Remover Café' }));
    expect(confirmar).not.toHaveBeenCalled();
    expect(useGrana.getState().lancamentos).toEqual([]);
    expect(screen.getByRole('status', { name: 'Aviso' })).toHaveTextContent('"Café" removido');
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(useGrana.getState().lancamentos).toEqual([cafe]);
    expect(screen.queryByRole('button', { name: 'Desfazer' })).toBeNull();
  });

  it('remover pelo teclado leva o foco ao Desfazer; desfazer devolve o foco à tela', async () => {
    const cafe = { id: 'a', tipo: 'gasto' as const, valor: 1000, data: '2026-12-01', descricao: 'Café', criadoEm: AJUSTE.definidoEm };
    semear({ ajuste: AJUSTE, lancamentos: [cafe] });
    render(<Lancamentos />);
    screen.getByRole('button', { name: 'Remover Café' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Desfazer' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(useGrana.getState().lancamentos).toEqual([cafe]);
    expect(screen.getByRole('heading', { level: 1, name: 'Lançamentos' })).toHaveFocus();
  });

  it('remover com o mouse não rouba o foco (o aviso continua sumindo sozinho)', async () => {
    semear({ ajuste: AJUSTE, lancamentos: [{ id: 'a', tipo: 'gasto', valor: 1000, data: '2026-12-01', descricao: 'Café', criadoEm: AJUSTE.definidoEm }] });
    render(<Lancamentos />);
    await userEvent.click(screen.getByRole('button', { name: 'Remover Café' }));
    expect(screen.getByRole('button', { name: 'Desfazer' })).not.toHaveFocus();
  });

  it('duas remoções seguidas: um aviso só, "2 itens removidos", e Desfazer devolve as duas', async () => {
    const cafe = { id: 'a', tipo: 'gasto' as const, valor: 750, data: '2026-12-01', descricao: 'Café', criadoEm: AJUSTE.definidoEm };
    const onibus = { id: 'b', tipo: 'gasto' as const, valor: 440, data: '2026-12-02', descricao: 'Ônibus', criadoEm: AJUSTE.definidoEm };
    semear({ ajuste: AJUSTE, lancamentos: [cafe, onibus] });
    render(<Lancamentos />);
    await userEvent.click(screen.getByRole('button', { name: 'Remover Café' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remover Ônibus' }));
    expect(screen.getByRole('status', { name: 'Aviso' })).toHaveTextContent('2 itens removidos');
    expect(screen.getAllByRole('button', { name: 'Desfazer' })).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(useGrana.getState().lancamentos.map((l) => l.id).sort()).toEqual(['a', 'b']);
  });

  it('o aviso some depois de 6 segundos e a remoção fica', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-08T12:00:00-03:00') });
    semear({ ajuste: AJUSTE, lancamentos: [{ id: 'a', tipo: 'gasto', valor: 1000, data: '2026-12-01', descricao: 'Café', criadoEm: AJUSTE.definidoEm }] });
    render(<Lancamentos />);
    fireEvent.click(screen.getByRole('button', { name: 'Remover Café' }));
    expect(screen.getByRole('button', { name: 'Desfazer' })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(5900));
    expect(screen.getByRole('button', { name: 'Desfazer' })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(200));
    expect(screen.queryByRole('button', { name: 'Desfazer' })).toBeNull();
    expect(useGrana.getState().lancamentos).toEqual([]);
  });

  describe('histórico por dia', () => {
    const l = (id: string, data: string, descricao = id): Lancamento => ({ id, tipo: 'gasto', valor: 1000, data, descricao, criadoEm: `${data}T10:00:00-03:00` });
    /** `n` lançamentos, dois por dia, de 08/12 para trás. */
    const muitos = (n: number) => Array.from({ length: n }, (_, i) => l(`g${i}`, somarDias('2026-12-08', -Math.floor(i / 2))));
    const historico = () => screen.getByRole('region', { name: 'Histórico' });
    const ids = () => within(historico()).getAllByRole('listitem').map((i) => i.dataset.id);
    const mais = () => screen.queryByRole('button', { name: 'Mostrar mais antigos' });

    it('títulos: hoje, ontem, só a data e, em outro ano, a data com o ano', async () => {
      semear({ ajuste: AJUSTE, lancamentos: [l('a', '2025-11-30'), l('b', '2026-12-07'), l('c', '2026-12-08'), l('d', '2026-12-01'), l('e', '2026-12-07')] });
      const { container } = render(<Lancamentos />);
      expect(within(historico()).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Hoje, 08/12', 'Ontem, 07/12', '01/12', '30/11/2025']);
      expect(within(screen.getByRole('list', { name: 'Ontem, 07/12' })).getAllByRole('listitem')).toHaveLength(2);
      expect(await axe(container)).toHaveNoViolations();
    });

    it('mostra 20, completa o último dia e traz mais 20 com o foco no primeiro novo, sem repetir', async () => {
      // Dois por dia; o dia do 20º ganha um terceiro.
      const lista = [...muitos(50), l('extra', somarDias('2026-12-08', -9))];
      semear({ ajuste: AJUSTE, lancamentos: lista });
      render(<Lancamentos />);
      expect(ids()).toHaveLength(21);
      const antes = ids();
      await userEvent.click(mais()!);
      expect(ids()).toHaveLength(41);
      expect(ids().slice(0, 21)).toEqual(antes);
      expect(document.activeElement).toBe(within(historico()).getAllByRole('listitem')[21]);
      await userEvent.click(mais()!);
      expect(new Set(ids()).size).toBe(51);
      expect(ids()).toHaveLength(51);
      expect(mais()).toBeNull();
    });

    it('com 20 ou menos, não há botão; o filtro também mostra 20 por vez', () => {
      semear({ ajuste: AJUSTE, lancamentos: muitos(20) });
      const { unmount } = render(<Lancamentos />);
      expect(mais()).toBeNull();
      unmount();
      busca = new URLSearchParams('categoria=comida');
      semear({ ajuste: AJUSTE, lancamentos: muitos(30).map((g) => ({ ...g, categoriaId: 'comida' })) });
      render(<Lancamentos />);
      expect(ids()).toHaveLength(20);
      expect(mais()).toBeInTheDocument();
    });

    it('definir o orçamento não recolhe o histórico já aberto', async () => {
      busca = new URLSearchParams('categoria=comida');
      semear({ ajuste: AJUSTE, lancamentos: muitos(30).map((g) => ({ ...g, categoriaId: 'comida' })) });
      render(<Lancamentos />);
      await userEvent.click(mais()!);
      await userEvent.click(screen.getByRole('button', { name: 'Definir orçamento' }));
      expect(ids()).toHaveLength(30);
    });
  });

  describe('movimento da linha nova', () => {
    let alvos: (string | undefined)[];
    beforeEach(() => {
      alvos = [];
      vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
      Element.prototype.animate = function (this: HTMLElement) {
        alvos.push(this.dataset.id);
        return {} as Animation;
      };
    });
    afterEach(() => {
      vi.unstubAllGlobals();
      Reflect.deleteProperty(Element.prototype, 'animate');
    });

    it('só a linha salva chega; remover e desfazer não animam', async () => {
      semear({ ajuste: AJUSTE, lancamentos: [{ id: 'a', tipo: 'gasto', valor: 1000, data: '2026-12-08', descricao: 'Café', criadoEm: AJUSTE.definidoEm }] });
      render(<Lancamentos />);
      expect(alvos).toEqual([]);
      await userEvent.type(screen.getByLabelText('Valor'), '5');
      await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
      expect(alvos).toEqual([useGrana.getState().lancamentos.at(-1)!.id]);
      await userEvent.click(screen.getByRole('button', { name: 'Remover Gasto' }));
      await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
      expect(alvos).toHaveLength(1);
    });
  });

  describe('categoria', () => {
    const ultimo = () => useGrana.getState().lancamentos.at(-1)!;
    const grupo = () => screen.getByRole('radiogroup', { name: 'Categoria' });
    const onibusAnterior: Lancamento = {
      id: 'antigo', tipo: 'gasto', valor: 440, data: '2026-12-07', descricao: 'Ônibus',
      criadoEm: '2026-12-07T08:00:00-03:00', categoriaId: 'transporte',
    };

    async function registrar(descricao = 'Lanche') {
      await userEvent.type(screen.getByLabelText('Valor'), '18,90');
      if (descricao) await userEvent.type(screen.getByLabelText('Descrição'), descricao);
      await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    }

    it('mostra as 8 categorias como opções, com o nome visível, e Outros marcada', () => {
      render(<Lancamentos />);
      const opcoes = within(grupo()).getAllByRole('radio');
      expect(opcoes).toHaveLength(8);
      expect(within(grupo()).getByText('Transporte')).toBeVisible();
      expect(within(grupo()).getByRole('radio', { name: 'Outros' })).toBeChecked();
    });

    it('escolher Transporte e salvar grava a categoria', async () => {
      render(<Lancamentos />);
      await userEvent.click(within(grupo()).getByRole('radio', { name: 'Transporte' }));
      await registrar();
      expect(ultimo().categoriaId).toBe('transporte');
    });

    it('sem escolher nada, o gasto vai para Outros', async () => {
      render(<Lancamentos />);
      await registrar();
      expect(ultimo().categoriaId).toBe('outros');
    });

    it('entrada não tem categoria', async () => {
      render(<Lancamentos />);
      await userEvent.click(screen.getByRole('radio', { name: 'Entrada' }));
      expect(screen.queryByRole('radiogroup', { name: 'Categoria' })).not.toBeInTheDocument();
      await registrar('Freela');
      expect(ultimo().categoriaId).toBeUndefined();
    });

    it('as setas trocam a categoria', async () => {
      render(<Lancamentos />);
      await userEvent.click(within(grupo()).getByRole('radio', { name: 'Comida' }));
      await userEvent.keyboard('{ArrowRight}');
      expect(within(grupo()).getByRole('radio', { name: 'Mercado' })).toBeChecked();
    });

    it('a descrição já usada sugere a categoria: marcada, anunciada e trocável com um toque', async () => {
      semear({ ajuste: AJUSTE, lancamentos: [onibusAnterior] });
      render(<Lancamentos />);
      await userEvent.type(screen.getByLabelText('Descrição'), 'ônibus');

      const sugerida = within(grupo()).getByRole('radio', { name: 'Transporte, sugerida' });
      expect(sugerida).toBeChecked();
      const anuncio = screen.getByText('Categoria sugerida: Transporte');
      expect(anuncio.closest('[aria-live="polite"]')).not.toBeNull();

      await userEvent.click(within(grupo()).getByRole('radio', { name: 'Lazer' }));
      expect(within(grupo()).getByRole('radio', { name: 'Lazer' })).toBeChecked();
      expect(screen.queryByText('Categoria sugerida: Transporte')).not.toBeInTheDocument();
    });

    it('depois que a pessoa escolhe, digitar a descrição não troca a escolha', async () => {
      semear({ ajuste: AJUSTE, lancamentos: [onibusAnterior] });
      render(<Lancamentos />);
      await userEvent.click(within(grupo()).getByRole('radio', { name: 'Lazer' }));
      await userEvent.type(screen.getByLabelText('Descrição'), 'Ônibus');
      expect(within(grupo()).getByRole('radio', { name: 'Lazer' })).toBeChecked();
      await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    });

    it('tocar na categoria sugerida confirma a escolha, mesmo que a descrição mude depois', async () => {
      semear({ ajuste: AJUSTE, lancamentos: [onibusAnterior] });
      render(<Lancamentos />);
      await userEvent.type(screen.getByLabelText('Descrição'), 'Ônibus');
      await userEvent.click(within(grupo()).getByRole('radio', { name: 'Transporte, sugerida' }));
      await userEvent.type(screen.getByLabelText('Descrição'), ' volta');
      expect(within(grupo()).getByRole('radio', { name: 'Transporte' })).toBeChecked();
    });

    it('tocar em Outros (já marcada) vale como escolha: a sugestão não troca', async () => {
      semear({ ajuste: AJUSTE, lancamentos: [onibusAnterior] });
      render(<Lancamentos />);
      await userEvent.click(within(grupo()).getByRole('radio', { name: 'Outros' }));
      await userEvent.type(screen.getByLabelText('Descrição'), 'Ônibus');
      expect(within(grupo()).getByRole('radio', { name: 'Outros' })).toBeChecked();
    });

    it('remover um lançamento de descrição longa encurta a descrição, não o "removido"', async () => {
      semear({ ajuste: AJUSTE, lancamentos: [{ ...onibusAnterior, descricao: 'Supermercado'.repeat(7).slice(0, 80) }] });
      render(<Lancamentos />);
      await userEvent.click(screen.getByRole('button', { name: /^Remover / }));
      expect(screen.getByText('"SupermercadoSupermercadoSupermercadoSup…" removido')).toBeInTheDocument();
    });

    it('pagamento de conta fixa aparece como "Conta fixa", não como Outros', () => {
      semear({ ajuste: AJUSTE, lancamentos: [{ ...onibusAnterior, descricao: 'Aluguel', categoriaId: undefined, contaFixaId: 'aluguel' }] });
      render(<Lancamentos />);
      const item = within(screen.getByRole('region', { name: 'Histórico' })).getByRole('listitem');
      expect(within(item).getByText('Conta fixa')).toBeInTheDocument();
      expect(within(item).queryByText('Outros')).not.toBeInTheDocument();
    });

    it('dinheiro guardado para uma meta aparece como "Meta", com o cofrinho, fora das categorias', () => {
      semear({ ajuste: AJUSTE, lancamentos: [{ ...onibusAnterior, descricao: 'Guardar para Viagem', categoriaId: undefined, metaId: 'viagem' }] });
      render(<Lancamentos />);
      const item = within(screen.getByRole('region', { name: 'Histórico' })).getByRole('listitem');
      expect(within(item).getByText('Meta')).toBeInTheDocument();
      expect(within(item).queryByText('Outros')).not.toBeInTheDocument();
      expect(item.querySelector('svg.lucide-piggy-bank')).not.toBeNull();
    });

    it('salvar com a sugestão grava a categoria sugerida', async () => {
      semear({ ajuste: AJUSTE, lancamentos: [onibusAnterior] });
      render(<Lancamentos />);
      await registrar('Ônibus');
      expect(ultimo().categoriaId).toBe('transporte');
    });

    it('depois de salvar, volta para Outros', async () => {
      render(<Lancamentos />);
      await userEvent.click(within(grupo()).getByRole('radio', { name: 'Transporte' }));
      await registrar();
      expect(within(grupo()).getByRole('radio', { name: 'Outros' })).toBeChecked();
    });

    it('o histórico mostra a categoria de cada gasto, com o nome', async () => {
      render(<Lancamentos />);
      await userEvent.click(within(grupo()).getByRole('radio', { name: 'Transporte' }));
      await registrar('Uber');
      const item = within(screen.getByRole('region', { name: 'Histórico' })).getByRole('listitem');
      expect(within(item).getByText('Transporte')).toBeInTheDocument();
      expect(within(item).queryByText('08/12')).not.toBeInTheDocument();
      expect(item.querySelector('[aria-hidden="true"].size-10')).toHaveClass('bg-cat-azul-tint');
    });

    it('gasto de categoria excluída aparece como Outros no histórico', () => {
      semear({ ajuste: AJUSTE, lancamentos: [{ ...onibusAnterior, categoriaId: 'apagada' }] });
      render(<Lancamentos />);
      const item = within(screen.getByRole('region', { name: 'Histórico' })).getByRole('listitem');
      expect(within(item).getByText('Outros')).toBeInTheDocument();
    });

    it('sem violações de acessibilidade com a sugestão ativa', async () => {
      semear({ ajuste: AJUSTE, lancamentos: [onibusAnterior] });
      const { container } = render(<Lancamentos />);
      await userEvent.type(screen.getByLabelText('Descrição'), 'Ônibus');
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('filtro por categoria (?categoria=)', () => {
    const l = (id: string, descricao: string, categoriaId?: string, tipo: Lancamento['tipo'] = 'gasto'): Lancamento => ({
      id, tipo, valor: 1000, data: '2026-12-05', descricao, criadoEm: '2026-12-05T10:00:00-03:00', categoriaId,
    });
    const historico = () => screen.getByRole('region', { name: 'Histórico' });

    it('mostra só os gastos da categoria e diz qual é o filtro', () => {
      busca = new URLSearchParams('categoria=comida');
      semear({ ajuste: AJUSTE, lancamentos: [l('a', 'Lanche', 'comida'), l('b', 'Ônibus', 'transporte'), l('c', 'Pix', undefined, 'entrada')] });
      render(<Lancamentos />);
      expect(within(historico()).getAllByRole('listitem')).toHaveLength(1);
      expect(within(historico()).getByText('Lanche')).toBeInTheDocument();
      expect(screen.getByText('Gastos em Comida, de todos os meses')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Ver todos os lançamentos' })).toHaveAttribute('href', '/lancamentos');
    });

    it('Outros inclui gastos sem categoria e de categoria excluída', () => {
      busca = new URLSearchParams('categoria=outros');
      semear({ ajuste: AJUSTE, lancamentos: [l('a', 'Lanche', 'comida'), l('b', 'Chaveiro'), l('c', 'Antigo', 'apagada')] });
      render(<Lancamentos />);
      expect(within(historico()).getAllByRole('listitem')).toHaveLength(2);
    });

    it('Outros não inclui pagamentos de conta fixa (a mesma conta do Início e de Ajustes)', () => {
      busca = new URLSearchParams('categoria=outros');
      semear({ ajuste: AJUSTE, lancamentos: [l('b', 'Chaveiro'), { ...l('c', 'Aluguel'), contaFixaId: 'aluguel' }] });
      render(<Lancamentos />);
      expect(within(historico()).getAllByRole('listitem')).toHaveLength(1);
      expect(within(historico()).getByText('Chaveiro')).toBeInTheDocument();
    });

    it('salvar um gasto de outra categoria avisa onde ele foi parar', async () => {
      busca = new URLSearchParams('categoria=comida');
      render(<Lancamentos />);
      await userEvent.type(screen.getByLabelText('Valor'), '5');
      await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
      expect(screen.getByText('Salvo em Outros. O histórico está mostrando só Comida. Ainda dá para gastar hoje R$ 120,00.')).toBeInTheDocument();
    });

    it('salvar uma entrada com o filtro ativo também avisa', async () => {
      busca = new URLSearchParams('categoria=comida');
      render(<Lancamentos />);
      await userEvent.click(screen.getByRole('radio', { name: 'Entrada' }));
      await userEvent.type(screen.getByLabelText('Valor'), '5');
      await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
      expect(screen.getByText('Entrada salva. O histórico está mostrando só Comida. Você pode gastar hoje R$ 125,20 por dia.')).toBeInTheDocument();
    });

    it('categoria que não existe: mostra tudo, sem filtro', () => {
      busca = new URLSearchParams('categoria=nada');
      semear({ ajuste: AJUSTE, lancamentos: [l('a', 'Lanche', 'comida'), l('b', 'Ônibus', 'transporte')] });
      render(<Lancamentos />);
      expect(within(historico()).getAllByRole('listitem')).toHaveLength(2);
      expect(screen.queryByText(/de todos os meses/)).not.toBeInTheDocument();
    });

    it('categoria sem gastos: explica e oferece ver todos', () => {
      busca = new URLSearchParams('categoria=saude');
      semear({ ajuste: AJUSTE, lancamentos: [l('a', 'Lanche', 'comida')] });
      render(<Lancamentos />);
      expect(screen.getByText('Nenhum gasto em Saúde ainda. Quando você registrar um, ele aparece aqui.')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Ver todos os lançamentos' })).toBeInTheDocument();
    });
  });

  describe('orçamento da categoria (Fase 4)', () => {
    const gasto = (id: string, valor: number, categoriaId = 'comida', data = '2026-12-05'): Lancamento => ({
      id, tipo: 'gasto', valor, data, descricao: `Gasto ${id}`, criadoEm: '2026-12-05T10:00:00-03:00', categoriaId,
    });
    const comOrcamento = (orcamentos: Record<string, number>) =>
      CATEGORIAS_INICIAIS.map((c) => (orcamentos[c.id] ? { ...c, orcamento: orcamentos[c.id] } : c));
    const cartaoOrcamento = () => screen.getByRole('region', { name: 'Comida em dezembro' });
    const comToast = () => render(<DesfazerProvider><Lancamentos /></DesfazerProvider>);

    it('com orçamento: título do mês, valores, barra, frase e "Mudar orçamento"', async () => {
      busca = new URLSearchParams('categoria=comida');
      semear({ ajuste: AJUSTE, lancamentos: [gasto('a', 1000), gasto('b', 9999, 'comida', '2026-11-20')], categorias: comOrcamento({ comida: 5000 }) });
      const { container } = render(<Lancamentos />);
      const c = cartaoOrcamento();
      expect(within(c).getByText((_, el) => el?.tagName === 'P' && /^R\$\s10,00 de R\$\s50,00$/.test(el.textContent ?? ''))).toBeInTheDocument();
      expect(within(c).getByRole('meter', { name: 'Orçamento de Comida' })).toBeInTheDocument();
      expect(within(c).getByText(/^Sobram R\$\s40,00 para 24 dias\.$/)).toBeInTheDocument();
      expect(within(c).getByRole('button', { name: 'Mudar orçamento' })).toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
    });

    it('passou: frase em coral com ícone, barra ainda neutra', () => {
      busca = new URLSearchParams('categoria=comida');
      semear({ ajuste: AJUSTE, lancamentos: [gasto('a', 6000)], categorias: comOrcamento({ comida: 5000 }) });
      render(<Lancamentos />);
      const frase = within(cartaoOrcamento()).getByText(/^Passou R\$\s10,00 do orçamento\. Se o mês mudou, mude o valor\.$/);
      expect(frase).toHaveClass('text-apertado-ink');
      expect(frase.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });

    it('sem orçamento: "Definir orçamento" abre o campo no lugar, com foco; salvar mostra a barra e devolve o foco', async () => {
      busca = new URLSearchParams('categoria=comida');
      semear({ ajuste: AJUSTE, lancamentos: [gasto('a', 1000), gasto('b', 18240, 'comida', '2026-11-20')] });
      render(<Lancamentos />);
      expect(screen.queryByRole('meter')).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Definir orçamento' }));
      const campo = screen.getByLabelText('Orçamento por mês');
      expect(campo).toHaveFocus();
      expect(screen.getByText('Em novembro foram R$ 182,40 em Comida.')).toBeInTheDocument();
      await userEvent.type(campo, '200');
      await userEvent.click(screen.getByRole('button', { name: 'Salvar orçamento' }));
      expect(useGrana.getState().categorias.find((c) => c.id === 'comida')?.orcamento).toBe(20000);
      expect(screen.getByRole('meter', { name: 'Orçamento de Comida' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Mudar orçamento' })).toHaveFocus();
    });

    it('valor inválido: erro no campo e nada salvo', async () => {
      busca = new URLSearchParams('categoria=comida');
      render(<Lancamentos />);
      await userEvent.click(screen.getByRole('button', { name: 'Definir orçamento' }));
      await userEvent.click(screen.getByRole('button', { name: 'Salvar orçamento' }));
      expect(screen.getByLabelText('Orçamento por mês')).toHaveAccessibleDescription(/Digite um valor/);
      expect(useGrana.getState().categorias.find((c) => c.id === 'comida')?.orcamento).toBeUndefined();
    });

    it('cancelar devolve o foco a "Definir orçamento" sem salvar', async () => {
      busca = new URLSearchParams('categoria=comida');
      render(<Lancamentos />);
      await userEvent.click(screen.getByRole('button', { name: 'Definir orçamento' }));
      await userEvent.type(screen.getByLabelText('Orçamento por mês'), '50');
      await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
      expect(screen.getByRole('button', { name: 'Definir orçamento' })).toHaveFocus();
      expect(useGrana.getState().categorias.find((c) => c.id === 'comida')?.orcamento).toBeUndefined();
    });

    it('"Mudar orçamento" traz o valor atual; "Tirar orçamento" avisa e Desfazer devolve', async () => {
      busca = new URLSearchParams('categoria=comida');
      semear({ ajuste: AJUSTE, lancamentos: [gasto('a', 1000)], categorias: comOrcamento({ comida: 5000 }) });
      comToast();
      await userEvent.click(screen.getByRole('button', { name: 'Mudar orçamento' }));
      expect(screen.getByLabelText('Orçamento por mês')).toHaveValue('50,00');
      await userEvent.click(screen.getByRole('button', { name: 'Tirar orçamento' }));
      expect(useGrana.getState().categorias.find((c) => c.id === 'comida')?.orcamento).toBeUndefined();
      expect(screen.getByText('Comida ficou sem orçamento.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Definir orçamento' })).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
      expect(useGrana.getState().categorias.find((c) => c.id === 'comida')?.orcamento).toBe(5000);
    });

    it('sem filtro, nada de orçamento na tela', () => {
      semear({ ajuste: AJUSTE, lancamentos: [gasto('a', 1000)], categorias: comOrcamento({ comida: 5000 }) });
      render(<Lancamentos />);
      expect(screen.queryByRole('meter')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /orçamento/ })).not.toBeInTheDocument();
    });

    it('um gasto novo em Comida atualiza a barra na hora', async () => {
      busca = new URLSearchParams('categoria=comida');
      semear({ ajuste: AJUSTE, lancamentos: [gasto('a', 1000)], categorias: comOrcamento({ comida: 5000 }) });
      render(<Lancamentos />);
      act(() => useGrana.getState().adicionarLancamento({ tipo: 'gasto', valor: 1500, data: '2026-12-08', descricao: 'Almoço', categoriaId: 'comida' }));
      expect(screen.getByRole('meter')).toHaveAttribute('aria-valuenow', '2500');
    });

    it('a sobra nunca parece maior que o dinheiro do mês', () => {
      busca = new URLSearchParams('categoria=comida');
      semear({ ajuste: { ...AJUSTE, valor: 2000 }, lancamentos: [gasto('a', 1000)], categorias: comOrcamento({ comida: 50000 }) });
      render(<Lancamentos />);
      expect(within(cartaoOrcamento()).getByText(/no orçamento, mas/)).toBeInTheDocument();
    });
  });
});

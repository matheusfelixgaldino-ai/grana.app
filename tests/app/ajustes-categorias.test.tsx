import { screen, within } from '@testing-library/react';
import { renderNoApp as render } from '../helpers/render';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import Ajustes from '@/app/(app)/ajustes/page';
import { useGrana } from '@/lib/dados/store';
import { categoriaDe } from '@/lib/categorias/regras';
import type { Lancamento } from '@/lib/folego/tipos';
import { AJUSTE, congelarHoje, semear } from '../helpers/dados';

const g = (id: string, categoriaId?: string): Lancamento => ({
  id, tipo: 'gasto', valor: 1000, data: '2026-12-05', descricao: id, criadoEm: '2026-12-05T10:00:00-03:00', categoriaId,
});
const LANCAMENTOS = [g('cinema', 'lazer'), g('show', 'lazer'), g('lanche', 'comida'), g('chaveiro')];

beforeEach(() => {
  congelarHoje();
  semear({ ajuste: AJUSTE, lancamentos: LANCAMENTOS });
});
afterEach(() => vi.useRealTimers());

const secao = () => screen.getByRole('region', { name: 'Categorias' });
const linha = (nome: string) =>
  within(within(secao()).getByRole('list')).getAllByRole('listitem').find((li) => within(li).queryByText(nome))!;

describe('Ajustes › Categorias', () => {
  it('lista as 8 categorias com a contagem de gastos e "Editar"', () => {
    render(<Ajustes />);
    expect(within(within(secao()).getByRole('list')).getAllByRole('listitem')).toHaveLength(8);
    expect(within(linha('Lazer')).getByText('2 gastos')).toBeInTheDocument();
    expect(within(linha('Comida')).getByText('1 gasto')).toBeInTheDocument();
    expect(within(linha('Saúde')).getByText('Nenhum gasto')).toBeInTheDocument();
    expect(within(linha('Outros')).getByText('1 gasto')).toBeInTheDocument();
    expect(within(secao()).getByRole('button', { name: 'Editar Lazer' })).toBeInTheDocument();
  });

  it('cria uma categoria com nome, ícone e cor, e volta o foco para "Nova categoria"', async () => {
    render(<Ajustes />);
    await userEvent.click(within(secao()).getByRole('button', { name: 'Nova categoria' }));
    const nome = within(secao()).getByLabelText('Nome');
    expect(nome).toHaveFocus();
    await userEvent.type(nome, 'Pet');
    await userEvent.click(within(within(secao()).getByRole('radiogroup', { name: 'Ícone' })).getByRole('radio', { name: 'Pata' }));
    await userEvent.click(within(within(secao()).getByRole('radiogroup', { name: 'Cor' })).getByRole('radio', { name: 'Azul' }));
    await userEvent.click(within(secao()).getByRole('button', { name: 'Salvar categoria' }));

    expect(useGrana.getState().categorias.at(-1)).toMatchObject({ nome: 'Pet', icone: 'pata', cor: 'azul' });
    expect(linha('Pet')).toBeTruthy();
    expect(within(secao()).getByRole('button', { name: 'Nova categoria' })).toHaveFocus();
  });

  it.each([
    ['', 'Dê um nome à categoria'],
    ['comida', 'Já existe uma categoria com esse nome'],
    ['Uma categoria com nome longo', 'Use até 24 caracteres'],
  ])('nome "%s" mostra o erro no campo e não salva', async (texto, erro) => {
    render(<Ajustes />);
    await userEvent.click(within(secao()).getByRole('button', { name: 'Nova categoria' }));
    if (texto) await userEvent.type(within(secao()).getByLabelText('Nome'), texto);
    await userEvent.click(within(secao()).getByRole('button', { name: 'Salvar categoria' }));
    const campo = within(secao()).getByLabelText('Nome');
    expect(campo).toHaveAttribute('aria-invalid', 'true');
    expect(campo).toHaveAccessibleDescription(erro);
    expect(useGrana.getState().categorias).toHaveLength(8);
  });

  it('renomeia Lazer para Rolê, e os gastos acompanham', async () => {
    render(<Ajustes />);
    await userEvent.click(within(secao()).getByRole('button', { name: 'Editar Lazer' }));
    const nome = within(secao()).getByLabelText('Nome');
    expect(nome).toHaveValue('Lazer');
    await userEvent.clear(nome);
    await userEvent.type(nome, 'Rolê');
    await userEvent.click(within(secao()).getByRole('button', { name: 'Salvar categoria' }));
    expect(within(linha('Rolê')).getByText('2 gastos')).toBeInTheDocument();
    const { lancamentos, categorias } = useGrana.getState();
    expect(categoriaDe(lancamentos[0], categorias).nome).toBe('Rolê');
    expect(within(secao()).getByRole('button', { name: 'Editar Rolê' })).toHaveFocus();
  });

  it('cancelar não muda nada e devolve o foco a "Editar"', async () => {
    render(<Ajustes />);
    await userEvent.click(within(secao()).getByRole('button', { name: 'Editar Lazer' }));
    await userEvent.type(within(secao()).getByLabelText('Nome'), 'xyz');
    await userEvent.click(within(secao()).getByRole('button', { name: 'Cancelar' }));
    expect(useGrana.getState().categorias.find((c) => c.id === 'lazer')!.nome).toBe('Lazer');
    expect(within(secao()).getByRole('button', { name: 'Editar Lazer' })).toHaveFocus();
  });

  it('excluir Lazer: os gastos passam a contar como Outros, e Desfazer devolve tudo', async () => {
    render(<Ajustes />);
    const antes = structuredClone(useGrana.getState().lancamentos);
    await userEvent.click(within(secao()).getByRole('button', { name: 'Editar Lazer' }));
    await userEvent.click(within(secao()).getByRole('button', { name: 'Excluir categoria' }));

    expect(screen.getByText('Lazer excluída. 2 gastos foram para Outros.')).toBeInTheDocument();
    expect(within(linha('Outros')).getByText('3 gastos')).toBeInTheDocument();
    expect(useGrana.getState().lancamentos).toEqual(antes);

    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(within(linha('Lazer')).getByText('2 gastos')).toBeInTheDocument();
    expect(useGrana.getState().categorias.findIndex((c) => c.id === 'lazer')).toBe(3);
  });

  it('excluir com ponteiro leva o foco ao "Editar" vizinho, não ao <body>', async () => {
    render(<Ajustes />);
    await userEvent.click(within(secao()).getByRole('button', { name: 'Editar Lazer' }));
    await userEvent.click(within(secao()).getByRole('button', { name: 'Excluir categoria' }));
    expect(within(secao()).getByRole('button', { name: 'Editar Saúde' })).toHaveFocus();
  });

  it('excluir pelo teclado leva o foco ao Desfazer', async () => {
    render(<Ajustes />);
    await userEvent.click(within(secao()).getByRole('button', { name: 'Editar Lazer' }));
    within(secao()).getByRole('button', { name: 'Excluir categoria' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Desfazer' })).toHaveFocus();
  });

  it('excluir duas e desfazer devolve as duas na ordem original', async () => {
    render(<Ajustes />);
    const ordem = useGrana.getState().categorias.map((c) => c.id);
    for (const nome of ['Lazer', 'Saúde']) {
      await userEvent.click(within(secao()).getByRole('button', { name: `Editar ${nome}` }));
      await userEvent.click(within(secao()).getByRole('button', { name: 'Excluir categoria' }));
    }
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(useGrana.getState().categorias.map((c) => c.id)).toEqual(ordem);
  });

  it('excluir uma categoria com 1 gasto usa o singular', async () => {
    render(<Ajustes />);
    await userEvent.click(within(secao()).getByRole('button', { name: 'Editar Comida' }));
    await userEvent.click(within(secao()).getByRole('button', { name: 'Excluir categoria' }));
    expect(screen.getByText('Comida excluída. 1 gasto foi para Outros.')).toBeInTheDocument();
  });

  it('com Outros renomeada, os textos usam o nome atual', () => {
    semear({ categorias: useGrana.getState().categorias.map((c) => (c.id === 'outros' ? { ...c, nome: 'Diversos' } : c)) });
    render(<Ajustes />);
    expect(within(secao()).getByText('Com elas, o Início mostra onde o dinheiro mais foi. Gasto sem categoria conta como Diversos.')).toBeInTheDocument();
  });

  it('"Excluir categoria" não usa coral (The Quiet Brand Rule)', async () => {
    render(<Ajustes />);
    await userEvent.click(within(secao()).getByRole('button', { name: 'Editar Lazer' }));
    expect(within(secao()).getByRole('button', { name: 'Excluir categoria' }).className).not.toContain('apertado');
  });

  it('Outros pode ser editada, mas não excluída', async () => {
    render(<Ajustes />);
    await userEvent.click(within(secao()).getByRole('button', { name: 'Editar Outros' }));
    expect(within(secao()).queryByRole('button', { name: 'Excluir categoria' })).not.toBeInTheDocument();
  });

  it('sem violações de acessibilidade com o formulário aberto', async () => {
    const { container } = render(<Ajustes />);
    await userEvent.click(within(secao()).getByRole('button', { name: 'Editar Lazer' }));
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('Ajustes › Categorias › orçamento', () => {
  const comida = () => useGrana.getState().categorias.find((c) => c.id === 'comida')!;
  const editar = async (nome: string) => userEvent.click(within(secao()).getByRole('button', { name: `Editar ${nome}` }));
  const campo = () => within(secao()).getByLabelText('Orçamento por mês (opcional)');
  const salvar = () => userEvent.click(within(secao()).getByRole('button', { name: 'Salvar categoria' }));

  it('dá um orçamento a Comida e mostra na linha, junto da contagem', async () => {
    render(<Ajustes />);
    await editar('Comida');
    await userEvent.type(campo(), '200');
    await salvar();
    expect(comida().orcamento).toBe(20000);
    expect(within(linha('Comida')).getByText(/^1 gasto · R\$\s200,00 por mês$/)).toBeInTheDocument();
  });

  it('apagar o campo tira o orçamento, sem erro', async () => {
    useGrana.getState().definirOrcamento('comida', 20000);
    render(<Ajustes />);
    await editar('Comida');
    expect(campo()).toHaveValue('200,00');
    await userEvent.clear(campo());
    await salvar();
    expect('orcamento' in comida()).toBe(false);
    // Como "Tirar orçamento" no detalhe da categoria: avisa e oferece Desfazer.
    expect(screen.getByText('Comida ficou sem orçamento.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(comida().orcamento).toBe(20000);
  });

  it('valor inválido: erro no campo, foco nele e nada gravado', async () => {
    render(<Ajustes />);
    await editar('Comida');
    await userEvent.type(campo(), 'abc');
    await salvar();
    expect(campo()).toHaveFocus();
    expect(campo()).toHaveAccessibleDescription(/Digite um valor/);
    expect('orcamento' in comida()).toBe(false);
  });

  it('mudar só a cor mantém o orçamento', async () => {
    useGrana.getState().definirOrcamento('comida', 20000);
    render(<Ajustes />);
    await editar('Comida');
    await userEvent.click(within(within(secao()).getByRole('radiogroup', { name: 'Cor' })).getByRole('radio', { name: 'Azul' }));
    await salvar();
    expect(comida()).toMatchObject({ cor: 'azul', orcamento: 20000 });
  });

  it('com gasto no mês anterior, a dica dá a referência; sem gasto, não há dica', async () => {
    semear({ ajuste: AJUSTE, lancamentos: [...LANCAMENTOS, { ...g('pizza', 'comida'), valor: 18240, data: '2026-11-20' }] });
    render(<Ajustes />);
    await editar('Comida');
    expect(campo()).toHaveAccessibleDescription('Em novembro foram R$ 182,40 em Comida.'.replace(' 182', '\u00a0182'));
    await userEvent.click(within(secao()).getByRole('button', { name: 'Cancelar' }));
    await editar('Saúde');
    expect(campo()).not.toHaveAccessibleDescription();
  });

  it('formulário aberto com orçamento: sem violações de acessibilidade', async () => {
    const { container } = render(<Ajustes />);
    await editar('Comida');
    expect(await axe(container)).toHaveNoViolations();
  });
});

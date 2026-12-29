import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Lancamentos from '@/app/(app)/lancamentos/page';
import { useGrana } from '@/lib/dados/store';
import { somarDias } from '@/lib/datas';
import type { Lancamento } from '@/lib/folego/tipos';
import { AJUSTE, congelarHoje, HOJE, semear } from '../helpers/dados';
import { renderNoApp as render } from '../helpers/render';

let busca = new URLSearchParams();
vi.mock('next/navigation', () => ({ useSearchParams: () => busca }));
beforeEach(() => {
  busca = new URLSearchParams();
  congelarHoje();
});
afterEach(() => vi.useRealTimers());

const l = (id: string, extra: Partial<Lancamento> = {}): Lancamento => ({
  id, tipo: 'gasto', valor: 750, data: '2026-12-07', descricao: 'Café', criadoEm: '2026-12-07T10:00:00-03:00', categoriaId: 'comida', ...extra,
});
const CAFE = l('cafe');
const ONIBUS = l('onibus', { descricao: 'Ônibus', valor: 440, categoriaId: 'transporte', data: HOJE });
const abrirCafe = (nome: string | RegExp = 'Editar Café, R$\u00a07,50') => userEvent.click(screen.getByRole('button', { name: nome }));
const form = (nome = 'Editar Café') => within(screen.getByRole('form', { name: nome }));
const salvo = (id = 'cafe') => useGrana.getState().lancamentos.find((x) => x.id === id)!;
const salvar = () => userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
async function trocar(campo: HTMLElement, texto: string) {
  await userEvent.clear(campo);
  await userEvent.type(campo, texto);
}

describe('editar no histórico', () => {
  it('a linha abre o formulário preenchido no lugar dela; o resto da lista e a lixeira continuam', async () => {
    semear({ ajuste: AJUSTE, lancamentos: [CAFE, ONIBUS] });
    const { container } = render(<Lancamentos />);
    expect(screen.getByRole('button', { name: 'Editar Café, R$\u00a07,50' })).toHaveAccessibleDescription('Comida');
    expect(screen.getByRole('button', { name: 'Remover Café' })).toBeInTheDocument();
    await abrirCafe();
    const f = form();
    expect(f.getByRole('radio', { name: 'Gasto' })).toBeChecked();
    expect(f.getByLabelText('Valor')).toHaveValue('7,50');
    expect(f.getByLabelText('Valor')).toHaveFocus();
    expect(f.getByLabelText('Descrição')).toHaveValue('Café');
    expect(f.getByRole('radio', { name: 'Comida' })).toBeChecked();
    expect(f.getByLabelText('Data')).toHaveValue('2026-12-07');
    expect(screen.queryByRole('button', { name: /^Editar Café/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Editar Ônibus, R$\u00a04,40' })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('salva tudo, e o foco volta para a linha, que mudou de dia', async () => {
    semear({ ajuste: AJUSTE, lancamentos: [CAFE, ONIBUS] });
    render(<Lancamentos />);
    await abrirCafe();
    const f = form();
    await trocar(f.getByLabelText('Valor'), '5');
    await trocar(f.getByLabelText('Descrição'), 'Cafezinho');
    await userEvent.click(f.getByRole('radio', { name: 'Lazer' }));
    fireEvent.change(f.getByLabelText('Data'), { target: { value: '2026-12-01' } });
    await salvar();
    expect(salvo()).toMatchObject({ valor: 500, descricao: 'Cafezinho', categoriaId: 'lazer', data: '2026-12-01', criadoEm: CAFE.criadoEm });
    const linha = within(screen.getByRole('list', { name: '01/12' })).getByRole('button', { name: 'Editar Cafezinho, R$\u00a05,00' });
    expect(linha).toHaveFocus();
  });

  it.each(['Cancelar', 'Escape'])('%s não salva, e o foco volta para a linha', async (como) => {
    semear({ ajuste: AJUSTE, lancamentos: [CAFE] });
    render(<Lancamentos />);
    await abrirCafe();
    await trocar(form().getByLabelText('Valor'), '99');
    if (como === 'Escape') await userEvent.keyboard('{Escape}');
    else await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(useGrana.getState().lancamentos).toEqual([CAFE]);
    expect(screen.queryByRole('form', { name: 'Editar Café' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Editar Café, R$\u00a07,50' })).toHaveFocus();
  });

  it('só um formulário aberto por vez', async () => {
    semear({ ajuste: AJUSTE, lancamentos: [CAFE, ONIBUS] });
    render(<Lancamentos />);
    await abrirCafe();
    await abrirCafe('Editar Ônibus, R$\u00a04,40');
    expect(screen.queryByRole('form', { name: 'Editar Café' })).toBeNull();
    expect(form('Editar Ônibus').getByLabelText('Valor')).toHaveFocus();
  });

  it('valor inválido: erro no campo e nada muda', async () => {
    semear({ ajuste: AJUSTE, lancamentos: [CAFE] });
    render(<Lancamentos />);
    await abrirCafe();
    await userEvent.clear(form().getByLabelText('Valor'));
    await salvar();
    expect(form().getByLabelText('Valor')).toHaveAccessibleDescription('Digite um valor, por exemplo 12,50');
    expect(form().getByLabelText('Valor')).toHaveFocus();
    expect(salvo()).toEqual(CAFE);
  });

  it('gasto para entrada esconde e tira a categoria; entrada para gasto começa em Outros', async () => {
    semear({ ajuste: AJUSTE, lancamentos: [CAFE, l('pix', { tipo: 'entrada', descricao: 'Ônibus', categoriaId: undefined }), ONIBUS] });
    render(<Lancamentos />);
    await abrirCafe();
    await userEvent.click(form().getByRole('radio', { name: 'Entrada' }));
    expect(form().queryByRole('radiogroup', { name: 'Categoria' })).toBeNull();
    await salvar();
    expect(salvo()).not.toHaveProperty('categoriaId');
    // "Ônibus" já foi Transporte: na edição não há sugestão.
    await abrirCafe('Editar Ônibus, R$\u00a07,50');
    await userEvent.click(form('Editar Ônibus').getByRole('radio', { name: 'Gasto' }));
    expect(form('Editar Ônibus').getByRole('radio', { name: 'Outros' })).toBeChecked();
    await salvar();
    expect(salvo('pix')).toMatchObject({ tipo: 'gasto', categoriaId: 'outros' });
  });

  it('salvar sem mexer na categoria não troca a de um gasto cuja categoria foi excluída', async () => {
    semear({ ajuste: AJUSTE, lancamentos: [l('cafe', { categoriaId: 'apagada' })] });
    render(<Lancamentos />);
    await abrirCafe();
    await trocar(form().getByLabelText('Valor'), '8');
    await salvar();
    expect(salvo()).toMatchObject({ valor: 800, categoriaId: 'apagada' });
  });

  it('pagamento de conta: só valor e data', async () => {
    semear({ ajuste: AJUSTE, lancamentos: [l('cafe', { descricao: 'Aluguel', categoriaId: undefined, contaFixaId: 'aluguel' })] });
    const { container } = render(<Lancamentos />);
    await abrirCafe('Editar Aluguel, R$\u00a07,50');
    const f = form('Editar Aluguel');
    expect(f.getByText('Conta fixa')).toBeInTheDocument();
    expect(f.queryByRole('radio')).toBeNull();
    expect(f.queryByLabelText('Descrição')).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
    fireEvent.change(f.getByLabelText('Data'), { target: { value: '2026-11-30' } });
    await salvar();
    expect(salvo()).toMatchObject({ data: '2026-11-30', mesConta: '2026-12', contaFixaId: 'aluguel' });
  });

  it('pagamento de conta: depois do fim do mês atual é erro no campo, com foco, e nada é salvo', async () => {
    // Conta de novembro: o limite segue o mês de hoje, não o da conta.
    const pago = l('cafe', { descricao: 'Aluguel', categoriaId: undefined, contaFixaId: 'aluguel', data: '2026-11-07', mesConta: '2026-11' });
    semear({ ajuste: AJUSTE, lancamentos: [pago] });
    render(<Lancamentos />);
    await abrirCafe('Editar Aluguel, R$\u00a07,50');
    const data = form('Editar Aluguel').getByLabelText('Data');
    expect(data).toHaveAttribute('max', '2026-12-31');
    expect(data).not.toHaveAttribute('min');
    fireEvent.change(data, { target: { value: '2027-01-01' } });
    await salvar();
    expect(data).toHaveAccessibleDescription('Escolha uma data até 31/12: a conta já está marcada como paga');
    expect(data).toHaveFocus();
    expect(salvo()).toEqual(pago);
    fireEvent.change(data, { target: { value: '2026-12-31' } });
    await salvar();
    expect(salvo()).toMatchObject({ data: '2026-12-31', mesConta: '2026-11' });
  });

  it('pagamento de conta: o dia e o mês do limite acompanham o mês atual', async () => {
    vi.setSystemTime(new Date('2027-02-10T12:00:00-03:00'));
    semear({ ajuste: AJUSTE, lancamentos: [l('cafe', { descricao: 'Aluguel', categoriaId: undefined, contaFixaId: 'aluguel', data: '2027-02-09' })] });
    render(<Lancamentos />);
    await abrirCafe('Editar Aluguel, R$\u00a07,50');
    const data = form('Editar Aluguel').getByLabelText('Data');
    fireEvent.change(data, { target: { value: '2027-03-01' } });
    await salvar();
    expect(data).toHaveAccessibleDescription('Escolha uma data até 28/02: a conta já está marcada como paga');
  });

  it('gasto comum pode ir para o mês que vem', async () => {
    semear({ ajuste: AJUSTE, lancamentos: [CAFE] });
    render(<Lancamentos />);
    await abrirCafe();
    expect(form().getByLabelText('Data')).not.toHaveAttribute('max');
    fireEvent.change(form().getByLabelText('Data'), { target: { value: '2027-01-01' } });
    await salvar();
    expect(salvo().data).toBe('2027-01-01');
  });

  it('guardado para meta: outro mês é erro no campo, com o mês certo', async () => {
    semear({ ajuste: AJUSTE, lancamentos: [l('cafe', { descricao: 'Guardar para Viagem', categoriaId: undefined, metaId: 'viagem' })] });
    render(<Lancamentos />);
    await abrirCafe('Editar Guardar para Viagem, R$\u00a07,50');
    const data = form('Editar Guardar para Viagem').getByLabelText('Data');
    expect(data).toHaveAttribute('min', '2026-12-01');
    expect(data).toHaveAttribute('max', '2026-12-31');
    fireEvent.change(data, { target: { value: '2026-11-30' } });
    await salvar();
    expect(data).toHaveAccessibleDescription('Escolha um dia de dezembro: esse valor conta para a meta nesse mês');
    expect(data).toHaveFocus();
    expect(salvo().data).toBe('2026-12-07');
  });

  it('saiu do filtro: o aviso diz onde está, e o foco vai para o título', async () => {
    busca = new URLSearchParams('categoria=comida');
    semear({ ajuste: AJUSTE, lancamentos: [CAFE] });
    render(<Lancamentos />);
    await abrirCafe();
    await userEvent.click(form().getByRole('radio', { name: 'Lazer' }));
    await salvar();
    expect(screen.getByText('Salvo em Lazer. O histórico está mostrando só Comida.')).toHaveAttribute('role', 'status');
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Histórico' })).toHaveFocus());
  });

  it('foi para além das que aparecem: o aviso diz o dia e como ver', async () => {
    const muitos = Array.from({ length: 30 }, (_, i) => l(`g${i}`, { descricao: `Gasto ${i}`, data: somarDias(HOJE, -i - 1) }));
    semear({ ajuste: AJUSTE, lancamentos: [ONIBUS, ...muitos] });
    render(<Lancamentos />);
    await abrirCafe('Editar Ônibus, R$\u00a04,40');
    fireEvent.change(form('Editar Ônibus').getByLabelText('Data'), { target: { value: '2026-11-08' } });
    await salvar();
    expect(screen.getByText('Lançamento salvo em 08/11. Para ver, toque em "Mostrar mais antigos".')).toHaveAttribute('role', 'status');
    expect(screen.getByRole('heading', { name: 'Histórico' })).toHaveFocus();
  });

  it('o dia da borda aparece inteiro: a linha que sai de vista por isso também é avisada', async () => {
    // 18 dias com 1 gasto e 5 gastos em 10/11: aparecem 23 linhas, e tirar uma encolhe a lista para 22.
    const dias = Array.from({ length: 18 }, (_, i) => l(`d${i}`, { descricao: `Dia ${i}`, data: somarDias(HOJE, -i) }));
    const borda = Array.from({ length: 5 }, (_, i) => l(`b${i}`, { descricao: `Borda ${i}`, data: '2026-11-10' }));
    const antigos = Array.from({ length: 3 }, (_, i) => l(`a${i}`, { descricao: `Antigo ${i}`, data: '2026-11-07' }));
    semear({ ajuste: AJUSTE, lancamentos: [...dias, ...borda, ...antigos] });
    render(<Lancamentos />);
    await abrirCafe('Editar Dia 3, R$\u00a07,50');
    fireEvent.change(form('Editar Dia 3').getByLabelText('Data'), { target: { value: '2026-11-08' } });
    await salvar();
    const linha = screen.queryByRole('button', { name: /^Editar Dia 3/ });
    const aviso = () => screen.queryByText(/^Lançamento salvo em 08\/11/);
    expect(linha).toBeNull();
    expect(aviso()).toBeInTheDocument();
    // Seguida a instrução, a frase sai.
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar mais antigos' }));
    expect(screen.getByRole('button', { name: /^Editar Dia 3/ })).toBeInTheDocument();
    expect(aviso()).toBeNull();
  });

  it('sem descrição própria, o nome acompanha a troca de tipo; com ela, fica', async () => {
    semear({ ajuste: AJUSTE, lancamentos: [l('e', { tipo: 'entrada', descricao: 'Entrada', categoriaId: undefined }), CAFE] });
    render(<Lancamentos />);
    await abrirCafe('Editar Entrada, R$\u00a07,50');
    await userEvent.click(form('Editar Entrada').getByRole('radio', { name: 'Gasto' }));
    expect(form('Editar Entrada').getByLabelText('Descrição')).toHaveValue('Gasto');
    await salvar();
    expect(salvo('e')).toMatchObject({ tipo: 'gasto', descricao: 'Gasto', categoriaId: 'outros' });
    await abrirCafe();
    await userEvent.click(form().getByRole('radio', { name: 'Entrada' }));
    expect(form().getByLabelText('Descrição')).toHaveValue('Café');
  });
});

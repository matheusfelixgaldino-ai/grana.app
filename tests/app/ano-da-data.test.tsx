import { act, fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Ajustes from '@/app/(app)/ajustes/page';
import Lancamentos from '@/app/(app)/lancamentos/page';
import { AvisoGravacao } from '@/components/AvisoGravacao';
import { lerCopia, montarCopia } from '@/lib/dados/copia';
import { useGrana } from '@/lib/dados/store';
import { AJUSTE, congelarHoje, semear } from '../helpers/dados';
import { gasto } from '../helpers/outra-aba';
import { renderNoApp as render } from '../helpers/render';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));

const ERRO = 'Confira o ano da data';
/** O getByText troca o espaço fixo do R$ por um comum. */
const PROBLEMA = `A cópia foi baixada, mas não poderá ser restaurada. A data de "Feira", de R$ 10,00, está errada: 15/12/20266. Corrija em Lançamentos e baixe de novo.`;
const lancamentos = () => useGrana.getState().lancamentos;
const mudarData = (campo: HTMLElement, data: string) => fireEvent.change(campo, { target: { value: data } });
const baixar = () => userEvent.click(screen.getByRole('button', { name: 'Baixar cópia' }));
const baixados: string[] = [];

beforeEach(() => {
  congelarHoje();
  baixados.length = 0;
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    baixados.push(this.download);
  });
  semear({ ajuste: AJUSTE });
});
afterEach(() => {
  vi.restoreAllMocks();
  act(() => useGrana.setState({}));
  vi.useRealTimers();
});

describe('ao registrar', () => {
  const registrar = async (data: string, valor = '10') => {
    render(<Lancamentos />);
    if (valor) await userEvent.type(screen.getByLabelText('Valor'), valor);
    mudarData(screen.getByLabelText('Data'), data);
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  };

  it.each(['20266-12-15', '1999-12-31', '2101-01-01', '0026-12-15'])('%s: erro no campo, com o foco nele, e nada é salvo', async (data) => {
    await registrar(data);
    const campo = screen.getByLabelText('Data');
    expect(campo).toHaveAccessibleDescription(ERRO);
    expect(campo).toBeInvalid();
    expect(campo).toHaveFocus();
    expect(screen.getByLabelText('Valor')).toHaveValue('10,00');
    expect(lancamentos()).toEqual([]);
    expect(screen.queryByText(/^Lançamento salvo/)).not.toBeInTheDocument();
  });

  it.each(['2000-01-01', '2100-12-31'])('%s é aceita', async (data) => {
    await registrar(data);
    expect(lancamentos()).toMatchObject([{ data, valor: 1000 }]);
  });

  it('corrigir a data tira o erro e salva', async () => {
    await registrar('20266-12-15');
    mudarData(screen.getByLabelText('Data'), '2026-12-07');
    expect(screen.queryByText(ERRO)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(lancamentos()).toMatchObject([{ data: '2026-12-07' }]);
  });

  it('valor e data errados: os dois erros aparecem, com o foco no primeiro', async () => {
    await registrar('20266-12-15', '');
    expect(screen.getByLabelText('Valor')).toBeInvalid();
    expect(screen.getByLabelText('Valor')).toHaveFocus();
    expect(screen.getByLabelText('Data')).toHaveAccessibleDescription(ERRO);
  });
});

describe('ao editar', () => {
  const editar = async (item: ReturnType<typeof gasto>, data: string) => {
    semear({ ajuste: AJUSTE, lancamentos: [item] });
    const tela = render(<Lancamentos />);
    await userEvent.click(screen.getByRole('button', { name: /^Editar / }));
    const form = within(screen.getByRole('form', { name: /^Editar / }));
    mudarData(form.getByLabelText('Data'), data);
    await userEvent.click(form.getByRole('button', { name: 'Salvar alterações' }));
    return { form, ...tela };
  };

  it.each([
    ['20266-12-15', {}],
    ['1999-12-31', {}],
    ['2101-01-01', {}],
    ['1999-12-31', { contaFixaId: 'aluguel', mesConta: '2026-12' }],
    ['20250-12-15', { contaFixaId: 'aluguel', mesConta: '2026-12' }],
  ])('%s %o: erro no campo, com o foco nele, e nada muda', async (data, extra) => {
    const { form, container } = await editar(gasto('a', 'Feira', extra), data);
    expect(form.getByLabelText('Data')).toHaveAccessibleDescription(ERRO);
    expect(form.getByLabelText('Data')).toHaveFocus();
    expect(lancamentos()).toEqual([gasto('a', 'Feira', extra)]);
    expect(await axe(container)).toHaveNoViolations();
  });

  it.each(['2000-01-01', '2100-12-31'])('%s é aceita', async (data) => {
    await editar(gasto('a'), data);
    expect(lancamentos()).toMatchObject([{ id: 'a', data }]);
  });

  it('os limites da conta e da meta continuam', async () => {
    const { form, unmount } = await editar(gasto('a', 'Feira', { contaFixaId: 'x', mesConta: '2026-12' }), '2027-01-01');
    expect(form.getByLabelText('Data')).toHaveAccessibleDescription(/^Escolha uma data até 31\/12/);
    unmount();
    const meta = await editar(gasto('b', 'Guardar', { metaId: 'x' }), '2026-11-30');
    expect(meta.form.getByLabelText('Data')).toHaveAccessibleDescription(/^Escolha um dia de dezembro/);
  });
});

describe('lançamento já salvo com data inválida', () => {
  const RUIM = gasto('a', 'Feira', { data: '20266-12-15' });

  it('o histórico mostra o ano inteiro, e nada é apagado nem corrigido sozinho', () => {
    semear({ ajuste: AJUSTE, lancamentos: [RUIM] });
    render(<Lancamentos />);
    expect(screen.getByRole('heading', { name: '15/12/20266' })).toBeInTheDocument();
    expect(lancamentos()).toEqual([RUIM]);
  });

  it.each([
    ['gasto comum', {}],
    ['pagamento de conta', { contaFixaId: 'x', mesConta: '2026-12' }],
    ['pagamento antigo, sem o mês da conta', { contaFixaId: 'x' }],
    ['guardado para meta', { metaId: 'x' }],
  ])('%s: abre, não salva sem corrigir a data, corrige, e a cópia passa a valer', async (_, extra) => {
    semear({ ajuste: AJUSTE, lancamentos: [{ ...RUIM, ...extra }] });
    render(<Lancamentos />);
    await userEvent.click(screen.getByRole('button', { name: /^Editar Feira/ }));
    const form = within(screen.getByRole('form', { name: 'Editar Feira' }));
    await userEvent.click(form.getByRole('button', { name: 'Salvar alterações' }));
    expect(form.getByLabelText('Data')).toHaveAccessibleDescription(ERRO);
    mudarData(form.getByLabelText('Data'), '2026-12-07');
    await userEvent.click(form.getByRole('button', { name: 'Salvar alterações' }));
    expect(lancamentos()).toMatchObject([{ id: 'a', data: '2026-12-07', valor: 1000 }]);
    expect(lerCopia(montarCopia(useGrana.getState(), new Date()))).toMatchObject({ ok: true, dados: { lancamentos: lancamentos() } });
  });

  it('Ajustes: baixa o arquivo, não diz "Cópia pronta" e aponta o lançamento; corrigido, a frase sai e a cópia fica pronta', async () => {
    semear({ ajuste: AJUSTE, lancamentos: [gasto('b', 'Pão'), RUIM] });
    const { container } = render(<Ajustes />);
    await baixar();
    expect(baixados).toEqual(['grana-copia-2026-12-08.json']);
    expect(container).not.toHaveTextContent('Cópia pronta');
    expect(screen.getByText(PROBLEMA).closest('[role=status]')).toHaveClass('text-apertado-ink');
    expect(await axe(container)).toHaveNoViolations();
    act(() => useGrana.getState().editarLancamento('a', { data: '2026-12-07' }));
    expect(screen.queryByText(PROBLEMA)).not.toBeInTheDocument();
    await baixar();
    expect(screen.getByText(/^Cópia pronta\./)).toBeInTheDocument();
  });

  it('Ajustes, ao conferir uma cópia: "Baixar cópia do que está aqui" também avisa', async () => {
    const boa = montarCopia(useGrana.getState(), new Date());
    semear({ ajuste: AJUSTE, lancamentos: [RUIM] });
    render(<Ajustes />);
    await userEvent.upload(screen.getByLabelText('Restaurar cópia'), new File([boa], 'c.json', { type: 'application/json' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Baixar cópia do que está aqui' }));
    expect(baixados).toHaveLength(1);
    expect(screen.getByText(PROBLEMA)).toBeInTheDocument();
  });

  it('outro problema: a frase traz o motivo da validação', async () => {
    semear({ ajuste: AJUSTE, lancamentos: [{ ...gasto('a', 'Feira'), valor: 10.5 }] });
    render(<Ajustes />);
    await baixar();
    expect(screen.getByText('A cópia foi baixada, mas não poderá ser restaurada. Esta cópia tem um valor que não está em centavos inteiros.')).toBeInTheDocument();
  });

  it('aviso de falha ao salvar: a mensagem aparece na faixa e sai quando a data é corrigida', async () => {
    semear({ ajuste: AJUSTE, lancamentos: [RUIM] });
    const { container } = render(<AvisoGravacao />);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('cheio', 'QuotaExceededError');
    });
    act(() => useGrana.getState().adicionarLancamento({ tipo: 'gasto', valor: 500, data: '2026-12-08', descricao: 'Pão' }));
    await baixar();
    expect(baixados).toHaveLength(1);
    expect(screen.getByRole('alert')).toHaveTextContent(/^Não deu para salvar neste aparelho/);
    expect(within(screen.getByRole('alert')).getByText(PROBLEMA)).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
    act(() => useGrana.getState().editarLancamento('a', { data: '2026-12-07' }));
    expect(screen.queryByText(PROBLEMA)).not.toBeInTheDocument();
    await baixar();
    expect(screen.queryByText(/não poderá ser restaurada/)).not.toBeInTheDocument();
  });
});

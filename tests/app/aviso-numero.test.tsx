import { Activity } from 'react';
import { cleanup, fireEvent, render as renderSolto, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Inicio from '@/app/(app)/page';
import Lancamentos from '@/app/(app)/lancamentos/page';
import { DesfazerProvider } from '@/components/Desfazer';
import type { ContaFixa, Meta } from '@/lib/folego/tipos';
import { AJUSTE, ALUGUEL, congelarHoje, semear } from '../helpers/dados';
import { renderNoApp as render } from '../helpers/render';

let busca = new URLSearchParams();
vi.mock('next/navigation', () => ({ useSearchParams: () => busca }));
beforeEach(() => {
  busca = new URLSearchParams();
  congelarHoje();
});
afterEach(() => vi.useRealTimers());

const VIAGEM: Meta = { id: 'viagem', nome: 'Viagem', valorMensal: 100000 };
interface Caso { saldo: number; tipo?: 'Entrada'; valor: string; contas?: ContaFixa[]; metas?: Meta[]; frase: string; numero: string }

async function salvar({ tipo, valor }: Pick<Caso, 'tipo' | 'valor'>, data?: string) {
  if (tipo) await userEvent.click(screen.getByRole('radio', { name: tipo }));
  await userEvent.type(screen.getByLabelText('Valor'), valor);
  if (data) fireEvent.change(screen.getByLabelText('Data'), { target: { value: data } });
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
}

// 08/12: faltam 24 dias, contando hoje.
it.each<[string, Caso]>([
  ['já gastou, ainda há cota', { saldo: 300000, valor: '10', frase: 'Ainda dá para gastar hoje R$ 115,00.', numero: 'R$115,00' }],
  ['sem gasto hoje', { saldo: 230000, tipo: 'Entrada', valor: '100', frase: 'Você pode gastar hoje R$ 100,00 por dia.', numero: 'R$100,00' }],
  ['passou da cota', { saldo: 24000, valor: '20', frase: 'Você passou da cota de hoje em R$ 10,00.', numero: '−R$10,00' }],
  ['cota usada', { saldo: 24000, valor: '10', frase: 'Você já usou a cota de hoje.', numero: 'R$0,00' }],
  ['dinheiro acabou', { saldo: 1000, valor: '10', frase: 'Seu dinheiro do mês acabou.', numero: 'R$0,00' }],
  ['falta para fechar o mês', { saldo: 50000, contas: [ALUGUEL], valor: '10', frase: 'Faltam R$ 410,00 para fechar o mês.', numero: '−R$410,00' }],
  ['metas levam o resto', { saldo: 50000, metas: [VIAGEM], valor: '10', frase: 'Depois das metas, sobra para hoje R$ 0,00.', numero: 'R$0,00' }],
  ['menos de 1 centavo por dia', { saldo: 10, tipo: 'Entrada', valor: '0,10', frase: 'Sobra até o fim do mês R$ 0,20.', numero: 'R$0,20' }],
])('o aviso diz o número do Início: %s', async (_, c) => {
  semear({ ajuste: { ...AJUSTE, valor: c.saldo }, contas: c.contas ?? [], metas: c.metas ?? [] });
  render(<Lancamentos />);
  await salvar(c);
  expect(screen.getByText(`Lançamento salvo. ${c.frase}`)).toHaveAttribute('role', 'status');
  cleanup();
  render(<Inicio />);
  expect(screen.getByTestId('numero-valor')).toHaveTextContent(c.numero);
});

it('sem saldo informado, só diz que salvou', async () => {
  semear({ ajuste: null });
  render(<Lancamentos />);
  await salvar({ valor: '10' });
  expect(screen.getByText('Lançamento salvo')).toHaveAttribute('role', 'status');
});

it('sem saldo e com data futura, o aviso da data continua', async () => {
  semear({ ajuste: null });
  render(<Lancamentos />);
  await salvar({ valor: '10' }, '2026-12-20');
  expect(screen.getByText('Lançamento salvo em 20/12. O valor fica reservado até lá.')).toBeInTheDocument();
});

it('com data futura, o número já desconta o reservado', async () => {
  semear({ ajuste: { ...AJUSTE, valor: 250000 } });
  render(<Lancamentos />);
  await salvar({ valor: '100' }, '2026-12-20');
  expect(screen.getByText('Lançamento salvo em 20/12. O valor fica reservado até lá. Você pode gastar hoje R$ 100,00 por dia.')).toBeInTheDocument();
});

it('fora do filtro, o aviso diz onde ficou e o número', async () => {
  busca = new URLSearchParams('categoria=comida');
  semear({ ajuste: AJUSTE });
  render(<Lancamentos />);
  await salvar({ valor: '10' });
  expect(screen.getByText('Salvo em Outros. O histórico está mostrando só Comida. Ainda dá para gastar hoje R$ 115,00.')).toBeInTheDocument();
});

it('o aviso sai quando o número dele deixa de valer: depois de editar ou remover', async () => {
  semear({ ajuste: AJUSTE });
  render(<Lancamentos />);
  await salvar({ valor: '50' });
  expect(screen.getByText(/^Lançamento salvo\. Ainda dá/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /^Editar Gasto/ }));
  const valor = screen.getAllByLabelText('Valor')[1];
  await userEvent.clear(valor);
  await userEvent.type(valor, '5');
  await userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
  expect(screen.queryByText(/^Lançamento salvo/)).toBeNull();
  await salvar({ valor: '10' });
  expect(screen.getByText(/^Lançamento salvo\. Ainda dá/)).toBeInTheDocument();
  await userEvent.click(screen.getAllByRole('button', { name: 'Remover Gasto' })[0]);
  expect(screen.queryByText(/^Lançamento salvo/)).toBeNull();
});

it('voltar à tela com o aviso ainda válido não rola a página de novo', async () => {
  const rolar = vi.fn();
  Element.prototype.scrollIntoView = rolar;
  try {
    semear({ ajuste: AJUSTE });
    const tela = (visivel: boolean) => <DesfazerProvider><Activity mode={visivel ? 'visible' : 'hidden'}><Lancamentos /></Activity></DesfazerProvider>;
    const { rerender } = renderSolto(tela(true));
    await salvar({ valor: '50' });
    expect(rolar).toHaveBeenCalledTimes(1);
    rerender(tela(false));
    rerender(tela(true));
    expect(rolar).toHaveBeenCalledTimes(1);
  } finally {
    delete (Element.prototype as Partial<Element>).scrollIntoView;
  }
});

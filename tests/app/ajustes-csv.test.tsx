import { act, fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Ajustes from '@/app/(app)/ajustes/page';
import { useGrana } from '@/lib/dados/store';
import { DEMORA_LIBERAR_DOWNLOAD_MS } from '@/components/SecaoCSV';
import { AJUSTE, congelarHoje, semear } from '../helpers/dados';
import { renderNoApp as render } from '../helpers/render';

const CSV =
  'data;tipo;descricao;valor\n2026-12-07;gasto;Lanche;18,90\n2026-12-06;entrada;Freela;350,00\n2026-12-05;gasto;x;abc\n';

const arquivo = (conteudo: string, nome = 'extrato.csv') => new File([conteudo], nome, { type: 'text/csv' });

beforeEach(() => {
  congelarHoje();
  semear({ ajuste: AJUSTE });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Ajustes › Seus dados (CSV)', () => {
  it('importar: mostra o resumo e os erros e só grava ao confirmar', async () => {
    const { container } = render(<Ajustes />);
    await userEvent.upload(screen.getByLabelText('Importar CSV'), arquivo(CSV));

    expect(
      await screen.findByText('2 lançamentos prontos para importar · 1 linha com erro · 0 repetidos'),
    ).toBeInTheDocument();
    const erros = screen.getByRole('list', { name: 'Linhas com erro' });
    expect(within(erros).getByText('Linha 4: Valor inválido: abc')).toBeInTheDocument();
    expect(useGrana.getState().lancamentos).toEqual([]);
    expect(await axe(container)).toHaveNoViolations();

    await userEvent.click(screen.getByRole('button', { name: 'Importar 2 lançamentos' }));
    expect(useGrana.getState().lancamentos.map((l) => [l.descricao, l.valor])).toEqual([
      ['Lanche', 1890],
      ['Freela', 35000],
    ]);
    expect(screen.getByText('2 lançamentos importados')).toBeInTheDocument();
  });

  it('importar v2: avisa as categorias novas e as cria ao confirmar', async () => {
    render(<Ajustes />);
    const csv = 'data;tipo;descricao;valor;categoria\n2026-12-07;gasto;Ração;50,00;Pet\n2026-12-06;gasto;Farmácia;23,49;saude\n';
    await userEvent.upload(screen.getByLabelText('Importar CSV'), arquivo(csv));
    expect(await screen.findByText('Cria 1 categoria nova: Pet.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Importar 2 lançamentos' }));
    const { categorias, lancamentos } = useGrana.getState();
    const pet = categorias.find((c) => c.nome === 'Pet')!;
    expect(lancamentos.map((l) => l.categoriaId)).toEqual([pet.id, 'saude']);
  });

  it('importar v2: acima de 20 categorias novas, o resto entra em Outros e a tela avisa', async () => {
    render(<Ajustes />);
    const linhas = Array.from({ length: 22 }, (_, i) => `2026-12-07;gasto;Item ${i};1,00;Nova ${i}`).join('\n');
    await userEvent.upload(screen.getByLabelText('Importar CSV'), arquivo(`data;tipo;descricao;valor;categoria\n${linhas}\n`));
    expect(await screen.findByText(/Cria 20 categorias novas/)).toBeInTheDocument();
    expect(screen.getByText('2 categorias passaram do limite de 20. Os gastos delas vão para Outros.')).toBeInTheDocument();
  });

  it('importar v2: uma só categoria além do limite usa o singular e o nome atual de Outros', async () => {
    semear({ ajuste: AJUSTE, categorias: useGrana.getState().categorias.map((c) => (c.id === 'outros' ? { ...c, nome: 'Diversos' } : c)) });
    render(<Ajustes />);
    const linhas = Array.from({ length: 21 }, (_, i) => `2026-12-07;gasto;Item ${i};1,00;Nova ${i}`).join('\n');
    await userEvent.upload(screen.getByLabelText('Importar CSV'), arquivo(`data;tipo;descricao;valor;categoria\n${linhas}\n`));
    expect(await screen.findByText('1 categoria passou do limite de 20. Os gastos dela vão para Diversos.')).toBeInTheDocument();
  });

  it('exportar: o arquivo tem a coluna categoria', async () => {
    semear({
      ajuste: AJUSTE,
      lancamentos: [{ id: 'a', tipo: 'gasto', valor: 440, data: '2026-12-07', descricao: 'Ônibus', criadoEm: '2026-12-07T08:00:00-03:00', categoriaId: 'transporte' }],
    });
    let blob: Blob | undefined;
    vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => {
      blob = b as Blob;
      return 'blob:x';
    });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render(<Ajustes />);
    await userEvent.click(screen.getByRole('button', { name: 'Exportar CSV' }));
    expect(await blob!.text()).toContain('data;tipo;descricao;valor;categoria\r\n2026-12-07;gasto;Ônibus;4,40;Transporte');
  });

  it('importar: arquivo acima de 2 MB é recusado', async () => {
    render(<Ajustes />);
    const grande = arquivo('data;tipo;descricao;valor\n');
    Object.defineProperty(grande, 'size', { value: 2 * 1024 * 1024 + 1 });
    await userEvent.upload(screen.getByLabelText('Importar CSV'), grande);
    expect(await screen.findByText('Arquivo muito grande (máx. 2 MB)')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Importar \d/ })).not.toBeInTheDocument();
  });

  it('exportar: baixa grana-AAAA-MM-DD.csv', async () => {
    const criar = vi.fn<(obj: Blob | MediaSource) => string>(() => "blob:grana");
    URL.createObjectURL = criar;
    URL.revokeObjectURL = vi.fn();
    const cliques: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      cliques.push(this.download);
    });
    useGrana.setState({
      lancamentos: [
        { id: 'a', tipo: 'gasto', valor: 440, data: '2026-12-08', descricao: 'Ônibus', criadoEm: '2026-12-08T12:00:00Z' },
      ],
    });
    render(<Ajustes />);
    fireEvent.click(screen.getByRole('button', { name: 'Exportar CSV' }));
    expect(cliques).toEqual(['grana-2026-12-08.csv']);
    const blob = criar.mock.calls[0][0] as Blob;
    expect(await blob.text()).toContain('2026-12-08;gasto;Ônibus;4,40');
  });
  it('exportar no iOS Safari: o link fica na página no clique e só é liberado depois', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date('2026-12-08T12:00:00-03:00') });
    URL.createObjectURL = vi.fn(() => 'blob:grana');
    const liberar = vi.fn();
    URL.revokeObjectURL = liberar;
    const clicados: HTMLAnchorElement[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicados.push(this);
    });
    render(<Ajustes />);
    fireEvent.click(screen.getByRole('button', { name: 'Exportar CSV' }));
    expect(document.body.contains(clicados[0])).toBe(true);
    expect(liberar).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(DEMORA_LIBERAR_DOWNLOAD_MS));
    expect(liberar).toHaveBeenCalledWith('blob:grana');
    expect(document.body.contains(clicados[0])).toBe(false);
  });
});

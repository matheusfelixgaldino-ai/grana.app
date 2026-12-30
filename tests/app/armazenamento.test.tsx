import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PortaoDados } from '@/components/PortaoDados';
import { montarCopia } from '@/lib/dados/copia';
import { useGrana } from '@/lib/dados/store';
import { CATEGORIAS_INICIAIS } from '@/lib/categorias/catalogo';
import { gasto } from '../helpers/outra-aba';

const TITULO = 'Não conseguimos acessar seus dados neste navegador';

afterEach(async () => {
  localStorage.clear();
  await act(() => useGrana.persist.rehydrate());
});

describe('PortaoDados', () => {
  it('dados lidos: mostra o app', async () => {
    await act(() => useGrana.persist.rehydrate());
    render(<PortaoDados><p>conteúdo do app</p></PortaoDados>);
    expect(screen.getByText('conteúdo do app')).toBeInTheDocument();
  });

  it('dados ilegíveis: explica, foca o título e oferece tentar de novo e apagar com confirmação', async () => {
    localStorage.setItem('grana:v1', '{isto não é json');
    await act(() => useGrana.persist.rehydrate());
    const { container } = render(<PortaoDados><p>conteúdo do app</p></PortaoDados>);

    expect(screen.queryByText('conteúdo do app')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: TITULO })).toHaveFocus();
    expect(screen.getByText(/estão corrompidos/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();

    await userEvent.click(screen.getByRole('button', { name: 'Apagar dados deste navegador' }));
    expect(screen.getByText('Isso apaga os dados ilegíveis deste navegador. Não dá para desfazer.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Apagar e começar do zero' }));

    expect(await screen.findByText('conteúdo do app')).toBeInTheDocument();
    expect(localStorage.getItem('grana:v1') ?? '').not.toContain('isto não é json');
  });

  it('dados ilegíveis: "Manter" desiste de apagar', async () => {
    localStorage.setItem('grana:v1', '{isto não é json');
    await act(() => useGrana.persist.rehydrate());
    render(<PortaoDados><p>conteúdo do app</p></PortaoDados>);
    await userEvent.click(screen.getByRole('button', { name: 'Apagar dados deste navegador' }));
    await userEvent.click(screen.getByRole('button', { name: 'Manter' }));
    expect(screen.getByRole('button', { name: 'Apagar dados deste navegador' })).toBeInTheDocument();
    expect(localStorage.getItem('grana:v1')).toBe('{isto não é json');
  });

  it('armazenamento bloqueado: explica como liberar, sem opção de apagar', async () => {
    const persist = useGrana.persist;
    Object.defineProperty(useGrana, 'persist', { value: undefined, configurable: true, writable: true });
    try {
      const { container } = render(<PortaoDados><p>conteúdo do app</p></PortaoDados>);
      expect(screen.getByRole('heading', { level: 1, name: TITULO })).toBeInTheDocument();
      expect(screen.getByText(/aba anônima/)).toBeInTheDocument();
      expect(screen.getByText(/permita que este site salve dados/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Apagar dados deste navegador' })).not.toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
    } finally {
      Object.defineProperty(useGrana, 'persist', { value: persist, configurable: true, writable: true });
    }
  });
});

describe('dados ilegíveis: guardar e recuperar', () => {
  const RUIM = '{"state":{"lancamentos":[{"id":"a"';
  const copia = (mudar = (t: string) => t) => {
    const dados = { ajuste: null, contas: [], metas: [], lancamentos: [gasto('x', 'Da cópia')], categorias: CATEGORIAS_INICIAIS };
    return new File([mudar(montarCopia(dados, new Date('2026-11-20T12:00:00-03:00')))], 'grana-copia.json');
  };
  async function abrir() {
    localStorage.setItem('grana:v1', RUIM);
    await act(() => useGrana.persist.rehydrate());
    return render(<PortaoDados><p>conteúdo do app</p></PortaoDados>);
  }
  afterEach(() => vi.restoreAllMocks());

  it('não promete que o CSV recupera tudo', async () => {
    await abrir();
    expect(screen.queryByText(/recuperar tudo/)).not.toBeInTheDocument();
    expect(screen.getByText('Se você baixou uma cópia de segurança, restaure-a aqui: ela traz tudo de volta. Se só tem um CSV, apague os dados daqui e importe o arquivo em Ajustes: voltam os lançamentos, mas não o saldo, as contas, as metas nem os orçamentos.')).toBeInTheDocument();
  });

  it.each([false, true])('baixa o conteúdo bruto, como está (já confirmando o apagar: %s)', async (confirmando) => {
    let blob: Blob | undefined;
    let nome = '';
    URL.createObjectURL = vi.fn((b: Blob) => ((blob = b), 'blob:x'));
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { nome = this.download; });
    await abrir();
    if (confirmando) await userEvent.click(screen.getByRole('button', { name: 'Apagar dados deste navegador' }));
    await userEvent.click(screen.getByRole('button', { name: 'Baixar os dados com problema' }));
    expect(nome).toMatch(/^grana-dados-com-problema-\d{4}-\d{2}-\d{2}\.txt$/);
    expect(blob!.size).toBe(RUIM.length);
    expect(localStorage.getItem('grana:v1')).toBe(RUIM);
  });

  it('restaurar uma cópia: confere, confirma e abre o app com os dados dela', async () => {
    const { container } = await abrir();
    await userEvent.upload(screen.getByLabelText('Restaurar cópia'), copia());
    expect(await screen.findByRole('heading', { name: 'Restaurar a cópia de 20/11/2026?' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Aqui, hoje' })).toHaveTextContent('Dados que o app não consegue ler');
    expect(localStorage.getItem('grana:v1')).toBe(RUIM);
    expect(await axe(container)).toHaveNoViolations();
    await userEvent.click(screen.getByRole('button', { name: 'Restaurar esta cópia' }));
    expect(await screen.findByText('conteúdo do app')).toBeInTheDocument();
    expect(useGrana.getState().lancamentos).toEqual([gasto('x', 'Da cópia')]);
    expect(JSON.parse(localStorage.getItem('grana:v1')!).state.lancamentos).toHaveLength(1);
  });

  it('cópia inválida: recusa e não muda nada', async () => {
    await abrir();
    await userEvent.upload(screen.getByLabelText('Restaurar cópia'), copia((t) => t.replace('2026-12-08"', '2026-02-31"')));
    expect(await screen.findByText(/uma data que não existe \(31\/02\/2026\)/)).toBeInTheDocument();
    expect(localStorage.getItem('grana:v1')).toBe(RUIM);
  });

  it('se não der para salvar a cópia, diz e mantém os dados com problema', async () => {
    await abrir();
    await userEvent.upload(screen.getByLabelText('Restaurar cópia'), copia());
    await screen.findByRole('button', { name: 'Restaurar esta cópia' });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('cheio', 'QuotaExceededError'); });
    await userEvent.click(screen.getByRole('button', { name: 'Restaurar esta cópia' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Não deu para salvar a cópia neste aparelho. Libere espaço e tente de novo. Nada mudou aqui.');
    expect(screen.queryByText('conteúdo do app')).not.toBeInTheDocument();
    expect(localStorage.getItem('grana:v1')).toBe(RUIM);
  });

  it('outra aba consertou os dados: restaurar abre o app com eles, sem gravar por cima', async () => {
    await abrir();
    await userEvent.upload(screen.getByLabelText('Restaurar cópia'), copia());
    await screen.findByRole('button', { name: 'Restaurar esta cópia' });
    const bons = JSON.stringify({ state: { ajuste: null, contas: [], metas: [], lancamentos: [gasto('bom')], demo: false, origemExemplo: null, categorias: CATEGORIAS_INICIAIS }, version: 3 });
    localStorage.setItem('grana:v1', bons);
    // fireEvent: o clique chega antes de o foco da janela reler os dados.
    fireEvent.click(screen.getByRole('button', { name: 'Restaurar esta cópia' }));
    expect(await screen.findByText('conteúdo do app')).toBeInTheDocument();
    expect(localStorage.getItem('grana:v1')).toBe(bons);
  });

  it('outra aba consertou os dados: "Apagar" não os apaga', async () => {
    await abrir();
    await userEvent.click(screen.getByRole('button', { name: 'Apagar dados deste navegador' }));
    const bons = JSON.stringify({ state: { ajuste: null, contas: [], metas: [], lancamentos: [gasto('bom')], demo: false, origemExemplo: null, categorias: CATEGORIAS_INICIAIS }, version: 3 });
    localStorage.setItem('grana:v1', bons);
    await userEvent.click(screen.getByRole('button', { name: 'Apagar e começar do zero' }));
    expect(await screen.findByText('conteúdo do app')).toBeInTheDocument();
    expect(localStorage.getItem('grana:v1')).toBe(bons);
  });
});

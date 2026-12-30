import { act, screen, within } from '@testing-library/react';
import { renderNoApp as render } from '../helpers/render';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import Inicio from '@/app/(app)/page';
import { AvisoDemo } from '@/components/AvisoDemo';
import { useGrana } from '@/lib/dados/store';
import { AJUSTE, ALUGUEL, congelarHoje, gastos, semear } from '../helpers/dados';
import type { Lancamento, Meta } from '@/lib/folego/tipos';
import { CATEGORIAS_INICIAIS } from '@/lib/categorias/catalogo';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

beforeEach(congelarHoje);
afterEach(() => vi.useRealTimers());

describe('Início', () => {
  it('sem saldo: pede o saldo e mostra o R$ por dia', async () => {
    semear();
    render(<Inicio />);
    expect(screen.getByRole('heading', { level: 1, name: 'Quanto você tem hoje?' })).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Saldo atual'), '3.000,00');
    await userEvent.click(screen.getByRole('button', { name: 'Começar' }));
    expect(screen.getByText('Você pode gastar hoje 125 reais por dia')).toBeInTheDocument();
  });

  it('sem saldo: "ver com dados de exemplo" abre o demo no limite, com aviso para começar de verdade', async () => {
    semear();
    render(<><AvisoDemo /><Inicio /></>);
    expect(screen.queryByText('Você está vendo dados de exemplo')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ver com dados de exemplo' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Seu fôlego' })).toBeInTheDocument();
    expect(screen.getByText('No limite')).toBeInTheDocument();
    expect(screen.getByText('Você está vendo dados de exemplo')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Começar com meus dados' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Quanto você tem hoje?' })).toBeInTheDocument();
    expect(useGrana.getState().lancamentos).toEqual([]);
    expect(screen.queryByText('Você está vendo dados de exemplo')).not.toBeInTheDocument();
  });

  it('virada do dia com o app aberto: ao voltar para o app, o número é recalculado', () => {
    semear({ ajuste: AJUSTE });
    render(<Inicio />);
    expect(screen.getByText('Você pode gastar hoje 125 reais por dia')).toBeInTheDocument();
    act(() => {
      vi.setSystemTime(new Date('2026-12-09T07:00:00-03:00'));
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(screen.getByText('Você pode gastar hoje 130 reais e 43 centavos por dia')).toBeInTheDocument();
  });

  it('poucos dias de dados: aviso de estimativa lido junto com o estado', async () => {
    const ajusteHoje = { valor: 300000, definidoEm: '2026-12-08T09:00:00-03:00' };
    const lanche = { id: 'l1', tipo: 'gasto' as const, valor: 3000, data: '2026-12-08', descricao: 'Lanche', criadoEm: '2026-12-08T10:00:00-03:00' };
    semear({ ajuste: ajusteHoje, lancamentos: [lanche] });
    const { container } = render(<Inicio />);
    const aviso = screen.getByText('Estimativa com 1 dia de dados');
    // Mesmo parágrafo do selo: o leitor de tela lê "Folgado, Estimativa com 1 dia de dados".
    expect(aviso.closest('p')).toHaveTextContent(/^Folgado, Estimativa com 1 dia de dados$/);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('30 dias de dados: sem aviso de estimativa', () => {
    semear({ ajuste: AJUSTE, contas: [ALUGUEL], lancamentos: gastos(300000, 10) });
    render(<Inicio />);
    expect(screen.queryByText(/Estimativa com/)).not.toBeInTheDocument();
  });

  it('sem saldo: valor inválido não avança', async () => {
    semear();
    render(<Inicio />);
    await userEvent.type(screen.getByLabelText('Saldo atual'), 'abc');
    await userEvent.click(screen.getByRole('button', { name: 'Começar' }));
    expect(screen.getByLabelText('Saldo atual')).toHaveAccessibleDescription('Digite um valor, por exemplo 12,50');
    expect(screen.getByRole('heading', { level: 1, name: 'Quanto você tem hoje?' })).toBeInTheDocument();
  });

  it('apertado: número, régua, selo, frase, aviso e contas do mês', async () => {
    semear({ ajuste: AJUSTE, contas: [ALUGUEL], lancamentos: gastos(300000, 10) });
    const { container } = render(<Inicio />);
    expect(screen.getByText('Você passou da cota de hoje em 200 reais')).toBeInTheDocument(); // cota floor((210000 + 30000) / 24) = 100 reais; 300 já gastos hoje
    expect(screen.getByRole('meter', { name: 'Régua de fôlego' })).toBeInTheDocument();
    expect(screen.getByText('Apertado')).toBeInTheDocument();
    expect(screen.getByText('No ritmo atual, o dinheiro acaba 3 dias antes do fim do mês.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver onde ajustar' })).toHaveAttribute('href', '/lancamentos');
    expect(screen.getByRole('link', { name: 'Registrar gasto' })).toHaveAttribute('href', '/lancamentos#registrar');

    const contas = screen.getByRole('region', { name: 'Ainda vence este mês' });
    expect(within(contas).getByText('Aluguel')).toBeInTheDocument();
    expect(within(contas).getByText('R$ 900,00')).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('marcar conta como paga tira da lista sem mudar o disponível (o dinheiro já saiu do saldo)', async () => {
    semear({ ajuste: AJUSTE, contas: [ALUGUEL], lancamentos: gastos(300000, 10) });
    render(<Inicio />);
    await userEvent.click(screen.getByRole('button', { name: /Marcar como paga/ }));
    const contas = screen.getByRole('region', { name: 'Ainda vence este mês' });
    expect(within(contas).queryByText('Aluguel')).toBeNull();
    expect(within(contas).getByText('Tudo pago este mês')).toBeInTheDocument();
    expect(within(contas).getByText('Nenhuma conta fixa vence até o fim do mês.')).toBeInTheDocument();
    expect(screen.getByText('Você passou da cota de hoje em 200 reais')).toBeInTheDocument(); // cota floor((210000 + 30000) / 24) = 100 reais; 300 já gastos hoje
  });

  it('sem histórico: convite em vez de estado', () => {
    semear({ ajuste: AJUSTE, contas: [ALUGUEL] });
    render(<Inicio />);
    expect(screen.getByText('Registre seus gastos por alguns dias para ver seu fôlego.')).toBeInTheDocument();
    expect(screen.queryByText('Apertado')).toBeNull();
  });

  it('contas maiores que o saldo: frase sem dias e estado apertado', () => {
    semear({ ajuste: { ...AJUSTE, valor: 80000 }, contas: [ALUGUEL] });
    render(<Inicio />);
    expect(screen.getByText('Faltam 100 reais para fechar o mês')).toBeInTheDocument();
    expect(screen.getByText('As contas do mês já passam do seu saldo.')).toBeInTheDocument();
    expect(screen.getByText('Apertado')).toBeInTheDocument();
  });

  it('registrar um gasto hoje reduz o que ainda dá para gastar hoje (cota do dia)', () => {
    semear({ ajuste: AJUSTE, contas: [ALUGUEL] });
    useGrana.getState().adicionarLancamento({ tipo: 'gasto', valor: 5000, data: '2026-12-08', descricao: 'Lanche' });
    render(<Inicio />);
    expect(
      screen.getByText('Ainda dá para gastar hoje 37 reais e 50 centavos, dos 87 reais e 50 centavos por dia'),
    ).toBeInTheDocument();
  });
});

describe('Início: listas e ordem dos blocos', () => {
  const lanc = (i: number, data: string) => ({
    id: `r${i}`, tipo: 'gasto' as const, valor: 1000 + i, data, descricao: `Compra ${i}`, criadoEm: '2026-11-30T00:00:00-03:00',
  });

  it('mostra os 5 lançamentos mais recentes, do mais novo ao mais antigo', () => {
    const datas = ['2026-12-01', '2026-12-07', '2026-12-03', '2026-12-08', '2026-12-05', '2026-12-02', '2026-12-06'];
    semear({ ajuste: AJUSTE, lancamentos: datas.map((d, i) => lanc(i, d)) });
    render(<Inicio />);
    const ultimos = screen.getByRole('region', { name: 'Últimos lançamentos' });
    const itens = within(ultimos).getAllByRole('listitem');
    expect(itens).toHaveLength(5);
    expect(itens.map((li) => li.querySelector('.font-semibold')?.textContent)).toEqual(['Compra 3', 'Compra 1', 'Compra 6', 'Compra 4', 'Compra 2']);
    expect(within(ultimos).getByRole('link', { name: 'Ver todos os lançamentos' })).toHaveAttribute('href', '/lancamentos');
  });

  it('cada lançamento recente mostra o ícone e o nome da categoria, como em "Onde mais foi"', () => {
    semear({
      ajuste: AJUSTE,
      lancamentos: [
        { ...lanc(0, '2026-12-08'), categoriaId: 'transporte' },
        { ...lanc(1, '2026-12-07'), tipo: 'entrada' },
      ],
    });
    render(<Inicio />);
    const [gasto, entrada] = within(screen.getByRole('region', { name: 'Últimos lançamentos' })).getAllByRole('listitem');
    expect(within(gasto).getByText('Transporte')).toBeInTheDocument();
    expect(gasto.querySelector('[aria-hidden="true"].size-10')).toHaveClass('bg-cat-azul-tint');
    expect(within(entrada).getByText('Entrada')).toBeInTheDocument();
    expect(entrada.querySelector('[aria-hidden="true"].size-10')).toHaveClass('bg-folgado-tint');
  });

  it('"Últimos lançamentos" aparece em qualquer largura', () => {
    semear({ ajuste: AJUSTE, lancamentos: [lanc(0, '2026-12-08')] });
    render(<Inicio />);
    expect(screen.getByRole('region', { name: 'Últimos lançamentos' })).not.toHaveClass('hidden');
  });

  it('agrupa por dia: "Hoje", "Ontem" e só a data; a linha não repete a data', () => {
    semear({ ajuste: AJUSTE, lancamentos: ['2026-12-08', '2026-12-07', '2026-12-08', '2026-12-04'].map((d, i) => lanc(i, d)) });
    render(<Inicio />);
    const ultimos = screen.getByRole('region', { name: 'Últimos lançamentos' });
    expect(within(ultimos).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Hoje, 08/12', 'Ontem, 07/12', '04/12']);
    expect(within(within(ultimos).getByRole('list', { name: 'Hoje, 08/12' })).getAllByRole('listitem')).toHaveLength(2);
    for (const li of within(ultimos).getAllByRole('listitem')) expect(li).not.toHaveTextContent(/\d{2}\/\d{2}/);
  });

  it('sem lançamentos: explica e oferece registrar o primeiro gasto', () => {
    semear({ ajuste: AJUSTE });
    render(<Inicio />);
    const ultimos = screen.getByRole('region', { name: 'Últimos lançamentos' });
    expect(within(ultimos).getByText('Nenhum lançamento ainda. Quando você registrar um gasto ou uma entrada, ele aparece aqui.')).toBeInTheDocument();
    expect(within(ultimos).getByRole('link', { name: 'Registrar o primeiro gasto' })).toHaveAttribute('href', '/lancamentos');
  });

  it('sem contas cadastradas: explica e oferece "Adicionar conta fixa"', () => {
    semear({ ajuste: AJUSTE, lancamentos: gastos(30000, 10) });
    render(<Inicio />);
    const contas = screen.getByRole('region', { name: 'Ainda vence este mês' });
    expect(within(contas).getByText(/Você ainda não tem contas fixas\./)).toBeInTheDocument();
    expect(within(contas).getByRole('link', { name: 'Adicionar conta fixa' })).toHaveAttribute('href', '/ajustes#secao-contas');
  });

  it('as listas não têm ação primária: a única é "Registrar gasto", o botão branco do cartão principal', async () => {
    semear({ ajuste: AJUSTE, contas: [ALUGUEL], lancamentos: gastos(30000, 10) });
    const { container } = render(<Inicio />);
    const primarias = [...container.querySelectorAll('a, button')].filter((el) => /bg-(acao|bloco-texto)( |$)/.test(el.className));
    expect(primarias.map((el) => el.textContent)).toEqual(['Registrar gasto']);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('ordem de leitura mantida: título, número, régua, selo, ação, onde mais foi, seu mês, últimos lançamentos, contas', () => {
    semear({ ajuste: AJUSTE, contas: [ALUGUEL], lancamentos: gastos(30000, 10) });
    const { container } = render(<Inicio />);
    const ordem = [
      screen.getByRole('heading', { level: 1, name: 'Seu fôlego' }),
      screen.getByText(/gastar hoje \d+ reais/),
      screen.getByRole('meter'),
      screen.getByText('Folgado'),
      screen.getByRole('link', { name: 'Registrar gasto' }),
      screen.getByRole('heading', { name: 'Ainda vence este mês' }),
      screen.getByRole('heading', { name: 'Onde mais foi este mês' }),
      screen.getByRole('heading', { name: 'Seu mês, dia a dia' }),
      screen.getByRole('heading', { name: 'Últimos lançamentos' }),
    ];
    const todos = [...container.querySelectorAll('*')];
    const pos = ordem.map((el) => todos.indexOf(el));
    expect(pos).toEqual([...pos].sort((a, b) => a - b));
  });

  describe('Onde mais foi este mês', () => {
    const ANTES = '2026-11-30T00:00:00-03:00';
    let n = 0;
    const g = (categoriaId: string | undefined, valor: number, data = '2026-12-05', extra: Partial<Lancamento> = {}): Lancamento => ({
      id: `om${n++}`, tipo: 'gasto', valor, data, descricao: `Gasto ${n}`, criadoEm: ANTES, categoriaId, ...extra,
    });
    const mes = [
      g('comida', 6000), g('mercado', 3000), g('transporte', 1000), g('lazer', 500),
      g('comida', 99999, '2026-11-20'),
      g('mercado', 90000, '2026-12-05', { contaFixaId: 'aluguel' }),
    ];
    const secao = () => screen.getByRole('region', { name: 'Onde mais foi este mês' });

    it('lista as 3 maiores com ícone, nome, valor e parte dos gastos', () => {
      semear({ ajuste: AJUSTE, lancamentos: mes });
      render(<Inicio />);
      const itens = within(secao()).getAllByRole('listitem');
      expect(itens).toHaveLength(3);
      expect(itens.map((i) => i.textContent)).toEqual([
        expect.stringMatching(/Comida.*R\$\s60,00.*57% dos gastos/),
        expect.stringMatching(/Mercado.*R\$\s30,00.*29% dos gastos/),
        expect.stringMatching(/Transporte.*R\$\s10,00.*10% dos gastos/),
      ]);
      expect(itens[0].querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });

    it('diz que as contas fixas não entram na conta', () => {
      render(<Inicio />);
      expect(within(secao()).getByText('Sem contar as contas fixas.')).toBeInTheDocument();
    });

    it('cada categoria leva ao histórico filtrado', () => {
      semear({ ajuste: AJUSTE, lancamentos: mes });
      render(<Inicio />);
      expect(within(secao()).getByRole('link', { name: /^Comida/ })).toHaveAttribute('href', '/lancamentos?categoria=comida#historico');
    });

    it('"Ver todas as categorias" mostra o resto da lista no lugar', async () => {
      semear({ ajuste: AJUSTE, lancamentos: mes });
      render(<Inicio />);
      const botao = within(secao()).getByRole('button', { name: 'Ver todas as categorias' });
      expect(botao).toHaveAttribute('aria-expanded', 'false');
      await userEvent.click(botao);
      expect(within(secao()).getAllByRole('listitem')).toHaveLength(4);
      expect(within(secao()).getByRole('button', { name: 'Mostrar só as 3 maiores' })).toHaveAttribute('aria-expanded', 'true');
    });

    it('com até 3 categorias, não oferece "Ver todas"', () => {
      semear({ ajuste: AJUSTE, lancamentos: mes.slice(0, 3) });
      render(<Inicio />);
      expect(within(secao()).queryByRole('button')).not.toBeInTheDocument();
    });

    it('sem gastos no mês: explica o que vai aparecer', () => {
      semear({ ajuste: AJUSTE, lancamentos: [g('comida', 5000, '2026-11-20')] });
      render(<Inicio />);
      expect(within(secao()).getByText('Nenhum gasto do dia a dia este mês ainda. Quando você registrar um, aparece aqui onde o dinheiro mais foi.')).toBeInTheDocument();
      expect(within(secao()).queryByRole('list')).not.toBeInTheDocument();
    });

    it('não cria outro número em destaque: o número do dia continua o único', async () => {
      semear({ ajuste: AJUSTE, lancamentos: mes });
      const { container } = render(<Inicio />);
      expect(container.querySelectorAll('[data-testid="numero-valor"]')).toHaveLength(1);
      expect(secao().querySelector('.font-display:not(h2)')).toBeNull();
      expect(await axe(container)).toHaveNoViolations();
    });

    describe('com orçamento (Fase 4)', () => {
      const comOrcamento = (orcamentos: Record<string, number>) =>
        CATEGORIAS_INICIAIS.map((c) => (orcamentos[c.id] ? { ...c, orcamento: orcamentos[c.id] } : c));
      const textos = () => within(secao()).getAllByRole('listitem').map((i) => i.textContent?.replace(/\u00a0/g, ' '));

      it('sem aviso: troca a parte dos gastos pelo orçamento', () => {
        semear({ ajuste: AJUSTE, lancamentos: mes, categorias: comOrcamento({ comida: 20000 }) });
        render(<Inicio />);
        expect(textos()[0]).toMatch(/^Comida.*R\$ 60,00de R\$ 200,00$/);
        expect(textos()[0]).not.toMatch(/dos gastos/);
      });

      it('a barra mostra quanto do orçamento foi usado, com trilho e no máximo 100%; sem orçamento, compara com a maior', () => {
        // Comida: 60 de 66,67 (90%). Mercado: 30 de 25 (120%). Transporte, sem orçamento: 10 dos 60 da maior.
        semear({ ajuste: AJUSTE, lancamentos: mes, categorias: comOrcamento({ comida: 6667, mercado: 2500 }) });
        render(<Inicio />);
        const barra = (id: string) => secao().querySelector<HTMLElement>(`[data-barra="${id}"]`)!;
        const trilho = (id: string) => barra(id).closest('[data-parte="trilho"]');
        expect(parseFloat(barra('comida').style.width)).toBeCloseTo(90, 1);
        expect(trilho('comida')).not.toBeNull();
        expect(barra('mercado').style.width).toBe('100%');
        expect(trilho('mercado')).not.toBeNull();
        expect(parseFloat(barra('transporte').style.width)).toBeCloseTo(16.67, 1);
        expect(trilho('transporte')).toBeNull();
      });

      it('indo rápido: frase neutra com ícone; passou: frase em coral com ícone', () => {
        semear({ ajuste: AJUSTE, lancamentos: mes, categorias: comOrcamento({ transporte: 1800, mercado: 2500 }) });
        render(<Inicio />);
        const frase = (texto: RegExp) => within(secao()).getByText(texto);
        const rapido = frase(/^Indo rápido: já foi \d+% de R\$\s18,00$/);
        const passou = frase(/^Passou R\$\s5,00 do orçamento de R\$\s25,00$/);
        expect(rapido).not.toHaveClass('text-apertado-ink');
        expect(passou).toHaveClass('text-apertado-ink');
        for (const frase of [rapido, passou]) expect(frase.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      });

      it('uma categoria com aviso fora das 3 maiores aparece sem abrir "Ver todas"', async () => {
        semear({ ajuste: AJUSTE, lancamentos: mes, categorias: comOrcamento({ lazer: 400 }) });
        render(<Inicio />);
        expect(textos()).toHaveLength(4);
        expect(textos()[3]).toMatch(/^Lazer.*Passou R\$ 1,00 do orçamento de R\$ 4,00$/);
        expect(within(secao()).queryByRole('button')).not.toBeInTheDocument();
      });

      it('com aviso fora das 3 e mais categorias escondidas, o botão diz "Mostrar menos" quando aberto', async () => {
        semear({ ajuste: AJUSTE, lancamentos: [...mes, g('saude', 100)], categorias: comOrcamento({ saude: 100 }) });
        render(<Inicio />);
        // Saúde (R$ 1,00 de R$ 1,00, 100% em 26% do mês) está indo rápido: entra; Lazer fica escondida.
        expect(textos()).toHaveLength(4);
        await userEvent.click(within(secao()).getByRole('button', { name: 'Ver todas as categorias' }));
        expect(textos()).toHaveLength(5);
        expect(within(secao()).getByRole('button', { name: 'Mostrar menos' })).toHaveAttribute('aria-expanded', 'true');
      });

      it('virada do mês com o app aberto: o gasto zera e o orçamento continua', () => {
        vi.setSystemTime(new Date('2026-12-31T12:00:00-03:00'));
        semear({ ajuste: AJUSTE, lancamentos: mes, categorias: comOrcamento({ comida: 20000 }) });
        render(<Inicio />);
        expect(within(secao()).getByText(/de R\$\s200,00/)).toBeInTheDocument();
        act(() => {
          vi.setSystemTime(new Date('2027-01-01T08:00:00-03:00'));
          document.dispatchEvent(new Event('visibilitychange'));
        });
        expect(within(secao()).queryByRole('list')).not.toBeInTheDocument();
        expect(useGrana.getState().categorias.find((c) => c.id === 'comida')?.orcamento).toBe(20000);
      });

      it('orçamento não muda o R$ por dia nem cria outro medidor além da régua', () => {
        semear({ ajuste: AJUSTE, lancamentos: mes });
        const { container, unmount } = render(<Inicio />);
        const numero = container.querySelector('[data-testid="numero-valor"]')?.textContent;
        unmount();
        semear({ ajuste: AJUSTE, lancamentos: mes, categorias: comOrcamento({ comida: 1000, mercado: 2500 }) });
        const segundo = render(<Inicio />);
        expect(segundo.container.querySelector('[data-testid="numero-valor"]')?.textContent).toBe(numero);
        expect(screen.getAllByRole('meter')).toHaveLength(1);
      });
    });
  });

  describe('metas de economia (Fase 5)', () => {
    const VIAGEM: Meta = { id: 'viagem', nome: 'Viagem', valorMensal: 10000 };
    const vence = () => screen.getByRole('region', { name: 'Ainda vence este mês' });
    const numero = (c: HTMLElement) => c.querySelector('[data-testid="numero-valor"]')?.textContent;

    describe('guardar mais do que sobra depois das contas (saldo R$ 100, contas R$ 50, meta R$ 80)', () => {
      const LUZ = { id: 'luz', descricao: 'Luz', valor: 5000, diaVencimento: 28 };
      const CARA: Meta = { ...VIAGEM, valorMensal: 8000 };
      const AVISO = 'Depois das contas, sobram R$ 50,00. Guardar R$ 80,00 agora deixa faltando R$ 30,00 para fechar o mês.';
      const montar = () => {
        semear({ ajuste: { ...AJUSTE, valor: 10000 }, contas: [LUZ], metas: [CARA] });
        return render(<Inicio />);
      };
      const marcar = () => screen.getByRole('button', { name: 'Marcar como guardado: Guardar para Viagem' });

      it('avisa antes de registrar, sem gravar nada, com o foco no aviso', async () => {
        const { container } = montar();
        expect(numero(container)).toContain('0,00');
        await userEvent.click(marcar());
        expect(screen.getByText(AVISO)).toHaveFocus();
        expect(useGrana.getState().lancamentos).toHaveLength(0);
        expect(screen.queryByText(/Faltam/)).toBeNull();
        expect(await axe(container)).toHaveNoViolations();
      });

      it('"Agora não" fecha o aviso, não grava e devolve o foco a "Marcar como guardado"', async () => {
        montar();
        await userEvent.click(marcar());
        await userEvent.click(screen.getByRole('button', { name: 'Agora não: Guardar para Viagem' }));
        expect(screen.queryByText(AVISO)).toBeNull();
        expect(useGrana.getState().lancamentos).toHaveLength(0);
        expect(marcar()).toHaveFocus();
      });

      it('"Guardar mesmo assim" registra, diz quanto falta e oferece Desfazer, que volta ao R$ 0,00', async () => {
        const { container } = montar();
        await userEvent.click(marcar());
        await userEvent.click(screen.getByRole('button', { name: 'Guardar mesmo assim: Guardar para Viagem' }));
        expect(useGrana.getState().lancamentos).toMatchObject([{ metaId: 'viagem', valor: 8000 }]);
        expect(screen.getByText('R$ 80,00 guardados para Viagem. Faltam R$ 30,00 para fechar o mês.')).toBeInTheDocument();
        await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
        expect(useGrana.getState().lancamentos).toHaveLength(0);
        expect(numero(container)).toContain('0,00');
        expect(screen.queryByText(/Faltam/)).toBeNull();
        expect(marcar()).toBeInTheDocument();
      });

      it('Pular com o aviso aberto e depois Desfazer: a linha volta sem o aviso', async () => {
        montar();
        await userEvent.click(marcar());
        await userEvent.click(screen.getByRole('button', { name: 'Pular este mês: Guardar para Viagem' }));
        await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
        expect(screen.queryByText(AVISO)).toBeNull();
        expect(marcar()).toBeInTheDocument();
      });

      it('Escape fecha o aviso e devolve o foco', async () => {
        montar();
        await userEvent.click(marcar());
        await userEvent.keyboard('{Escape}');
        expect(screen.queryByText(AVISO)).toBeNull();
        expect(marcar()).toHaveFocus();
      });

      it('aviso aberto e o dinheiro muda (entrada): se a meta passa a caber, o aviso some e guardar é direto', async () => {
        montar();
        await userEvent.click(marcar());
        act(() => useGrana.getState().adicionarLancamento({ tipo: 'entrada', valor: 5000, data: '2026-12-08', descricao: 'Pix' }));
        expect(screen.queryByText(/deixa faltando/)).toBeNull();
        await userEvent.click(marcar());
        expect(useGrana.getState().lancamentos.filter((l) => l.metaId)).toHaveLength(1);
        expect(screen.queryByRole('button', { name: 'Desfazer' })).toBeNull();
      });

      it('depois de guardar, o foco vai para o título da seção', async () => {
        montar();
        await userEvent.click(marcar());
        await userEvent.click(screen.getByRole('button', { name: 'Guardar mesmo assim: Guardar para Viagem' }));
        expect(screen.getByRole('heading', { name: 'Ainda vence este mês' })).toHaveFocus();
      });

      it('sem sobra depois das contas, ou contas acima do saldo: o aviso diz isso', async () => {
        semear({ ajuste: { ...AJUSTE, valor: 5000 }, contas: [LUZ], metas: [CARA] });
        const { unmount } = render(<Inicio />);
        await userEvent.click(marcar());
        expect(screen.getByText('Depois das contas, não sobra nada. Guardar R$ 80,00 agora deixa faltando R$ 80,00 para fechar o mês.')).toBeInTheDocument();
        unmount();
        semear({ ajuste: { ...AJUSTE, valor: 3000 }, contas: [LUZ], metas: [CARA] });
        render(<Inicio />);
        await userEvent.click(marcar());
        expect(screen.getByText('As contas já passam do seu saldo em R$ 20,00. Guardar R$ 80,00 agora aumenta o que falta para R$ 100,00.')).toBeInTheDocument();
      });

      it('contribuição igual ao que sobra: guarda direto, sem aviso', async () => {
        semear({ ajuste: { ...AJUSTE, valor: 10000 }, contas: [LUZ], metas: [{ ...VIAGEM, valorMensal: 5000 }, { id: 'reserva', nome: 'Reserva', valorMensal: 1000 }] });
        render(<Inicio />);
        await userEvent.click(marcar());
        expect(screen.queryByText(/deixa faltando/)).toBeNull();
        // A outra meta pendente não muda a conta: Reserva (R$ 10,00) agora passa do que sobra (nada).
        await userEvent.click(screen.getByRole('button', { name: 'Marcar como guardado: Guardar para Reserva' }));
        expect(screen.getByText('Depois das contas, não sobra nada. Guardar R$ 10,00 agora deixa faltando R$ 10,00 para fechar o mês.')).toBeInTheDocument();
      });

      it('meta que cabe no que sobra é guardada direto, sem aviso', async () => {
        semear({ ajuste: { ...AJUSTE, valor: 10000 }, contas: [LUZ], metas: [{ ...VIAGEM, valorMensal: 5000 }] });
        render(<Inicio />);
        await userEvent.click(marcar());
        expect(screen.queryByText(/deixa faltando/)).toBeNull();
        expect(useGrana.getState().lancamentos).toMatchObject([{ metaId: 'viagem', valor: 5000 }]);
        expect(screen.queryByRole('button', { name: 'Desfazer' })).toBeNull();
      });
    });

    it('a meta pendente aparece em "Ainda vence este mês" e sai antes do R$ por dia', async () => {
      semear({ ajuste: AJUSTE, contas: [ALUGUEL], lancamentos: gastos(210000, 10) });
      const sem = render(<Inicio />);
      const semMeta = numero(sem.container);
      sem.unmount();
      semear({ ajuste: AJUSTE, contas: [ALUGUEL], metas: [VIAGEM], lancamentos: gastos(210000, 10) });
      const { container } = render(<Inicio />);
      expect(numero(container)).not.toBe(semMeta);
      const linha = within(vence()).getByText('Guardar para Viagem').closest('li')!;
      expect(within(linha).getByText('R$ 100,00')).toBeInTheDocument();
      expect(within(linha).getByText('meta de economia')).toBeInTheDocument();
      expect(within(linha).getByRole('button', { name: 'Marcar como guardado: Guardar para Viagem' })).toBeInTheDocument();
      expect(within(linha).getByRole('button', { name: 'Pular este mês: Guardar para Viagem' })).toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
    });

    it('"Marcar como guardado" tira da lista sem mudar o número do dia', async () => {
      semear({ ajuste: AJUSTE, contas: [ALUGUEL], metas: [VIAGEM], lancamentos: gastos(210000, 10) });
      const { container } = render(<Inicio />);
      const antes = numero(container);
      await userEvent.click(screen.getByRole('button', { name: /^Marcar como guardado/ }));
      expect(within(vence()).queryByText('Guardar para Viagem')).toBeNull();
      expect(numero(container)).toBe(antes);
      expect(useGrana.getState().lancamentos.at(-1)).toMatchObject({ metaId: 'viagem', valor: 10000, data: '2026-12-08', descricao: 'Guardar para Viagem' });
    });

    it('"Pular este mês" tira da lista, devolve o valor ao R$ por dia e oferece Desfazer', async () => {
      semear({ ajuste: AJUSTE, contas: [ALUGUEL], metas: [VIAGEM], lancamentos: gastos(210000, 10) });
      const { container } = render(<Inicio />);
      const antes = numero(container);
      await userEvent.click(screen.getByRole('button', { name: /^Pular este mês/ }));
      expect(within(vence()).queryByText('Guardar para Viagem')).toBeNull();
      expect(numero(container)).not.toBe(antes);
      expect(screen.getByText('Viagem fica para o mês que vem.')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
      expect(within(vence()).getByText('Guardar para Viagem')).toBeInTheDocument();
      expect(numero(container)).toBe(antes);
    });

    it('pelo teclado, o foco não se perde quando a linha marcada sai da lista', async () => {
      semear({ ajuste: AJUSTE, contas: [ALUGUEL], metas: [VIAGEM], lancamentos: gastos(210000, 10) });
      render(<Inicio />);
      screen.getByRole('button', { name: /^Marcar como paga/ }).focus();
      await userEvent.keyboard('{Enter}');
      expect(screen.getByRole('heading', { name: 'Ainda vence este mês' })).toHaveFocus();
      screen.getByRole('button', { name: /^Marcar como guardado/ }).focus();
      await userEvent.keyboard('{Enter}');
      expect(screen.getByRole('heading', { name: 'Ainda vence este mês' })).toHaveFocus();
    });

    it('só metas, sem contas fixas: mostra a meta, sem o convite das contas', () => {
      semear({ ajuste: AJUSTE, metas: [VIAGEM], lancamentos: gastos(210000, 10) });
      render(<Inicio />);
      expect(within(vence()).getByText('Guardar para Viagem')).toBeInTheDocument();
      expect(within(vence()).queryByText(/Você ainda não tem contas fixas/)).toBeNull();
    });

    const FRASE_METAS = 'Suas metas levam o que sobra do mês. Se precisar desse dinheiro, dá para pular uma este mês.';

    it('tudo pago e guardado: diz isso', async () => {
      semear({ ajuste: AJUSTE, contas: [ALUGUEL], metas: [VIAGEM], lancamentos: gastos(210000, 10) });
      render(<Inicio />);
      await userEvent.click(screen.getByRole('button', { name: /^Marcar como paga/ }));
      await userEvent.click(screen.getByRole('button', { name: /^Marcar como guardado/ }));
      expect(within(vence()).getByText('Tudo pago e guardado este mês.')).toBeInTheDocument();
    });

    it('as contas cabem, mas as metas não: sem dívida, com a saída de pular', () => {
      semear({ ajuste: { ...AJUSTE, valor: 95000 }, contas: [ALUGUEL], metas: [VIAGEM] });
      render(<Inicio />);
      expect(screen.getByText(FRASE_METAS)).toBeInTheDocument();
      expect(screen.queryByText(/Faltam/)).toBeNull();
    });

    it('as contas já passam do saldo: a frase fala só das contas', () => {
      semear({ ajuste: { ...AJUSTE, valor: 80000 }, contas: [ALUGUEL], metas: [VIAGEM] });
      render(<Inicio />);
      expect(screen.getByText('As contas do mês já passam do seu saldo.')).toBeInTheDocument();
    });

    it('só metas, sem contas: "Tudo guardado este mês." e "As metas do mês…"', async () => {
      semear({ ajuste: AJUSTE, metas: [VIAGEM], lancamentos: gastos(210000, 10) });
      const { unmount } = render(<Inicio />);
      await userEvent.click(screen.getByRole('button', { name: /^Marcar como guardado/ }));
      expect(within(vence()).getByText('Tudo guardado este mês.')).toBeInTheDocument();
      unmount();
      semear({ ajuste: { ...AJUSTE, valor: 5000 }, metas: [VIAGEM] });
      render(<Inicio />);
      expect(screen.getByText(FRASE_METAS)).toBeInTheDocument();
    });

    it('contas pagas, só a meta passa do saldo: a frase fala só das metas', () => {
      semear({ ajuste: { ...AJUSTE, valor: 5000 }, contas: [ALUGUEL], metas: [VIAGEM], lancamentos: [{ id: 'p', tipo: 'gasto', valor: 90000, data: '2026-12-02', descricao: 'Aluguel', criadoEm: '2026-12-02T09:00:00-03:00', contaFixaId: 'aluguel', foraDoSaldo: true }] });
      render(<Inicio />);
      expect(screen.getByText(FRASE_METAS)).toBeInTheDocument();
    });

    it('com meta, "Onde mais foi este mês" avisa que as metas ficam de fora', () => {
      semear({ ajuste: AJUSTE, metas: [VIAGEM], lancamentos: gastos(210000, 10) });
      render(<Inicio />);
      expect(screen.getByText('Sem contar contas fixas e metas.')).toBeInTheDocument();
    });

    it('meta pulada não conta como guardada: "Nada mais para guardar este mês."', async () => {
      semear({ ajuste: AJUSTE, metas: [VIAGEM], lancamentos: gastos(210000, 10) });
      render(<Inicio />);
      await userEvent.click(screen.getByRole('button', { name: /^Pular este mês/ }));
      expect(within(vence()).getByText('Nada mais para guardar este mês.')).toBeInTheDocument();
      expect(within(vence()).queryByText(/guardado este mês/)).toBeNull();
    });

    it('contas pagas e meta pulada: "Tudo pago, e nada mais para guardar este mês."', () => {
      semear({ ajuste: AJUSTE, contas: [ALUGUEL], metas: [{ ...VIAGEM, pulados: ['2026-12'] }], lancamentos: [{ id: 'p', tipo: 'gasto', valor: 90000, data: '2026-12-02', descricao: 'Aluguel', criadoEm: '2026-11-30T00:00:00-03:00', contaFixaId: 'aluguel' }] });
      render(<Inicio />);
      expect(within(vence()).getByText('Tudo pago, e nada mais para guardar este mês.')).toBeInTheDocument();
    });

    it('sem metas, "Ainda vence este mês" continua como antes', () => {
      semear({ ajuste: AJUSTE, contas: [ALUGUEL], lancamentos: gastos(210000, 10) });
      render(<Inicio />);
      expect(within(vence()).queryByText(/Guardar para|meta/)).toBeNull();
    });
  });
});

describe('Início: gasto agendado para este mês', () => {
  const agendar = (valor: number) => useGrana.getState().adicionarLancamento({ tipo: 'gasto', valor, data: '2026-12-20', descricao: 'Presente' });
  const META: Meta = { id: 'viagem', nome: 'Viagem', valorMensal: 8000 };

  it('sai do R$ por dia, mas não do saldo; a sobra para as metas também o desconta', async () => {
    semear({ ajuste: { ...AJUSTE, valor: 10000 }, metas: [META] });
    agendar(5000);
    render(<Inicio />);
    await userEvent.click(screen.getByRole('button', { name: /^Marcar como guardado/ }));
    expect(screen.getByText('Depois dos gastos agendados, sobram R$ 50,00. Guardar R$ 80,00 agora deixa faltando R$ 30,00 para fechar o mês.')).toBeInTheDocument();
  });

  it.each([
    [[], 12000, 'Os gastos agendados já passam do seu saldo.'],
    [[], 10000, 'Os gastos agendados levam todo o seu saldo.'],
    [[ALUGUEL], 12000, 'As contas do mês e os gastos agendados já passam do seu saldo.'],
  ])('a frase diz o que passa do saldo', (contas, valor, frase) => {
    semear({ ajuste: { ...AJUSTE, valor: 10000 }, contas });
    agendar(valor);
    render(<Inicio />);
    expect(screen.getByText(frase)).toBeInTheDocument();
  });
});

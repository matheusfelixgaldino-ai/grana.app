import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { useGrana } from '@/lib/dados/store';
import { sugerirCategoria } from '@/lib/categorias/regras';
import { calcularFolego, contasPendentes } from '@/lib/folego/calculo';
import { saldoAtual } from '@/lib/folego/saldo';
import { metasPendentes, totalGuardado } from '@/lib/metas/calculo';
import { CATEGORIAS_INICIAIS } from '@/lib/categorias/catalogo';
import { leituraFalhou } from '@/lib/dados/store';

const HOJE = '2026-12-08';
const VAZIO = { ajuste: null, contas: [], metas: [], lancamentos: [], demo: false, categorias: CATEGORIAS_INICIAIS };

beforeEach(() => {
  useGrana.setState(VAZIO);
});
afterEach(() => vi.useRealTimers());

describe('useGrana', () => {
  it('definirSaldo grava o valor e o instante', () => {
    useGrana.getState().definirSaldo(300000);
    const { ajuste } = useGrana.getState();
    expect(ajuste?.valor).toBe(300000);
    expect(Number.isNaN(Date.parse(ajuste!.definidoEm))).toBe(false);
  });

  it('adicionarLancamento gera id e criadoEm', () => {
    useGrana.getState().adicionarLancamento({ tipo: 'gasto', valor: 4590, data: '2026-12-08', descricao: 'Mercado' });
    const [l] = useGrana.getState().lancamentos;
    expect(l.id).toBeTruthy();
    expect(l.criadoEm).toBeTruthy();
    expect(l).toMatchObject({ tipo: 'gasto', valor: 4590, data: '2026-12-08', descricao: 'Mercado' });
  });

  it('adicionarLancamentos importa em lote com ids distintos', () => {
    useGrana.getState().adicionarLancamentos([
      { tipo: 'gasto', valor: 100, data: '2026-12-01', descricao: 'a' },
      { tipo: 'entrada', valor: 200, data: '2026-12-02', descricao: 'b' },
    ]);
    const ids = useGrana.getState().lancamentos.map((l) => l.id);
    expect(new Set(ids).size).toBe(2);
  });

  it('removerLancamento remove só o alvo', () => {
    const s = useGrana.getState();
    s.adicionarLancamento({ tipo: 'gasto', valor: 1, data: '2026-12-08', descricao: 'a' });
    s.adicionarLancamento({ tipo: 'gasto', valor: 2, data: '2026-12-08', descricao: 'b' });
    const alvo = useGrana.getState().lancamentos[0].id;
    useGrana.getState().removerLancamento(alvo);
    expect(useGrana.getState().lancamentos.map((l) => l.descricao)).toEqual(['b']);
  });

  it('marcarContaPaga cria gasto com contaFixaId, valor e descrição da conta', () => {
    useGrana.getState().adicionarConta({ descricao: 'Aluguel', valor: 90000, diaVencimento: 10 });
    const conta = useGrana.getState().contas[0];
    useGrana.getState().marcarContaPaga(conta.id, '2026-12-08');
    expect(useGrana.getState().lancamentos[0]).toMatchObject({
      tipo: 'gasto', valor: 90000, data: '2026-12-08', descricao: 'Aluguel', contaFixaId: conta.id,
    });
  });

  it('removerConta não apaga os gastos já pagos daquela conta', () => {
    useGrana.getState().adicionarConta({ descricao: 'Luz', valor: 15000, diaVencimento: 5 });
    const conta = useGrana.getState().contas[0];
    useGrana.getState().marcarContaPaga(conta.id, '2026-12-08');
    useGrana.getState().removerConta(conta.id);
    expect(useGrana.getState().contas).toEqual([]);
    expect(useGrana.getState().lancamentos).toHaveLength(1);
  });

  it('persiste em localStorage["grana:v1"] e reidrata', async () => {
    useGrana.getState().definirSaldo(12345);
    const gravado = JSON.parse(localStorage.getItem('grana:v1')!);
    expect(gravado.state.ajuste.valor).toBe(12345);
    expect(gravado.version).toBe(3);
    expect(gravado.state.categorias).toEqual(CATEGORIAS_INICIAIS);

    useGrana.setState(VAZIO);
    localStorage.setItem('grana:v1', JSON.stringify(gravado));
    await useGrana.persist.rehydrate();
    expect(useGrana.getState().ajuste?.valor).toBe(12345);
  });

  it('restaurarLancamento devolve o mesmo lançamento (mesmo id e criadoEm)', () => {
    useGrana.getState().adicionarLancamento({ tipo: 'gasto', valor: 1890, data: '2026-12-08', descricao: 'Lanche' });
    const original = useGrana.getState().lancamentos[0];
    useGrana.getState().removerLancamento(original.id);
    useGrana.getState().restaurarLancamento(original);
    expect(useGrana.getState().lancamentos).toEqual([original]);
  });

  it('restaurarConta devolve a mesma conta e não duplica', () => {
    useGrana.getState().adicionarConta({ descricao: 'Celular', valor: 4999, diaVencimento: 12 });
    const conta = useGrana.getState().contas[0];
    useGrana.getState().removerConta(conta.id);
    useGrana.getState().restaurarConta(conta);
    useGrana.getState().restaurarConta(conta);
    expect(useGrana.getState().contas).toEqual([conta]);
  });
  it('carregarDemo preenche saldo, contas e lançamentos e liga o modo demo', () => {
    useGrana.getState().carregarDemo();
    const s = useGrana.getState();
    expect(s.demo).toBe(true);
    expect(s.ajuste).not.toBeNull();
    expect(s.contas.length).toBeGreaterThan(0);
    expect(s.lancamentos.length).toBeGreaterThan(10);
  });

  it('apagarTudo volta ao estado inicial e desliga o modo demo', () => {
    useGrana.getState().carregarDemo();
    useGrana.getState().apagarTudo();
    expect(useGrana.getState()).toMatchObject(VAZIO);
  });

  it('persiste o modo demo', () => {
    useGrana.getState().carregarDemo();
    expect(JSON.parse(localStorage.getItem('grana:v1')!).state.demo).toBe(true);
  });
  it('importar um CSV antigo não troca a categoria que a pessoa escolheu à mão', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-10T12:00:00-03:00') });
    const s = useGrana.getState();
    s.adicionarLancamento({ tipo: 'gasto', valor: 1000, data: '2026-12-10', descricao: 'Padaria', categoriaId: 'lazer' });
    vi.setSystemTime(new Date('2026-12-11T12:00:00-03:00'));
    s.importarLancamentos([{ tipo: 'gasto', valor: 900, data: '2026-06-10', descricao: 'Padaria', categoria: 'Comida' }]);
    const { lancamentos, categorias } = useGrana.getState();
    expect(sugerirCategoria('Padaria', lancamentos, categorias)).toBe('lazer');
    expect(sugerirCategoria('Padaria', [...lancamentos].reverse(), categorias)).toBe('lazer');
  });

  it('importarLancamentos depois do saldo: o histórico não sai do saldo de novo', () => {
    useGrana.getState().definirSaldo(150000);
    useGrana.getState().importarLancamentos([
      { tipo: 'gasto', valor: 40000, data: '2026-11-20', descricao: 'Mercado' },
      { tipo: 'entrada', valor: 100000, data: '2026-11-05', descricao: 'Salário' },
    ]);
    const { ajuste, lancamentos } = useGrana.getState();
    expect(lancamentos).toHaveLength(2);
    expect(saldoAtual(ajuste!, lancamentos, HOJE)).toBe(150000);
  });

  it('adicionarConta já paga este mês: registra o pagamento sem tirar de novo do saldo', () => {
    useGrana.getState().definirSaldo(150000);
    useGrana.getState().adicionarConta({ descricao: 'Aluguel', valor: 90000, diaVencimento: 5 }, { pagaEm: '2026-12-05' });
    const { ajuste, contas, lancamentos } = useGrana.getState();
    expect(contasPendentes(contas, lancamentos, '2026-12-08')).toEqual([]);
    expect(saldoAtual(ajuste!, lancamentos, HOJE)).toBe(150000);
    expect(lancamentos[0]).toMatchObject({ contaFixaId: contas[0].id, data: '2026-12-05', valor: 90000 });
  });

  describe('categorias', () => {
    const lancamentosComLazer = () => {
      const s = useGrana.getState();
      s.adicionarLancamento({ tipo: 'gasto', valor: 2800, data: '2026-12-08', descricao: 'Cinema', categoriaId: 'lazer' });
      s.adicionarLancamento({ tipo: 'gasto', valor: 1890, data: '2026-12-08', descricao: 'Lanche', categoriaId: 'comida' });
      return useGrana.getState().lancamentos;
    };

    it('começa com as categorias iniciais', () => {
      expect(useGrana.getState().categorias).toEqual(CATEGORIAS_INICIAIS);
    });

    it('adicionarLancamento guarda a categoria do gasto', () => {
      const [cinema] = lancamentosComLazer();
      expect(cinema.categoriaId).toBe('lazer');
    });

    it('adicionarCategoria cria com id novo e devolve o id', () => {
      const id = useGrana.getState().adicionarCategoria({ nome: 'Pet', icone: 'pata', cor: 'azul' });
      expect(id).toBeTruthy();
      expect(useGrana.getState().categorias.at(-1)).toEqual({ id, nome: 'Pet', icone: 'pata', cor: 'azul' });
    });

    it('editarCategoria troca nome, ícone e cor, mantendo o id', () => {
      useGrana.getState().editarCategoria('lazer', { nome: 'Rolê', icone: 'musica', cor: 'ambar' });
      expect(useGrana.getState().categorias.find((c) => c.id === 'lazer')).toEqual({
        id: 'lazer', nome: 'Rolê', icone: 'musica', cor: 'ambar',
      });
    });

    it('removerCategoria não altera nenhum lançamento', () => {
      const antes = structuredClone(lancamentosComLazer());
      useGrana.getState().removerCategoria('lazer');
      expect(useGrana.getState().categorias.some((c) => c.id === 'lazer')).toBe(false);
      expect(useGrana.getState().lancamentos).toEqual(antes);
    });

    it('restaurar uma categoria cujo nome foi reusado devolve com um nome livre', () => {
      const lazer = useGrana.getState().categorias.find((c) => c.id === 'lazer')!;
      useGrana.getState().removerCategoria('lazer');
      useGrana.getState().adicionarCategoria({ nome: 'lazer', icone: 'musica', cor: 'azul' });
      useGrana.getState().restaurarCategoria(lazer, 3);
      expect(useGrana.getState().categorias.find((c) => c.id === 'lazer')!.nome).toBe('Lazer 2');
    });

    it('restaurarCategoria devolve a categoria na mesma posição e não duplica', () => {
      const lazer = CATEGORIAS_INICIAIS.find((c) => c.id === 'lazer')!;
      useGrana.getState().removerCategoria('lazer');
      useGrana.getState().restaurarCategoria(lazer, 3);
      useGrana.getState().restaurarCategoria(lazer, 3);
      expect(useGrana.getState().categorias).toEqual(CATEGORIAS_INICIAIS);
    });

    it('Outros não pode ser excluída', () => {
      useGrana.getState().removerCategoria('outros');
      expect(useGrana.getState().categorias).toEqual(CATEGORIAS_INICIAIS);
    });

    it('apagarTudo volta às categorias iniciais', () => {
      useGrana.getState().adicionarCategoria({ nome: 'Pet', icone: 'pata', cor: 'azul' });
      useGrana.getState().apagarTudo();
      expect(useGrana.getState().categorias).toEqual(CATEGORIAS_INICIAIS);
    });

    it('importarLancamentos cria as categorias novas e liga cada gasto pelo nome', () => {
      useGrana.getState().importarLancamentos(
        [
          { tipo: 'gasto', valor: 5000, data: '2026-12-01', descricao: 'Ração', categoria: 'Pet' },
          { tipo: 'gasto', valor: 2349, data: '2026-12-02', descricao: 'Farmácia', categoria: 'Saúde' },
          { tipo: 'gasto', valor: 1000, data: '2026-12-03', descricao: 'Chaveiro' },
        ],
        ['Pet'],
      );
      const { categorias, lancamentos } = useGrana.getState();
      const pet = categorias.find((c) => c.nome === 'Pet')!;
      expect(pet).toMatchObject({ icone: 'etiqueta', cor: 'ardosia' });
      expect(lancamentos.map((l) => l.categoriaId)).toEqual([pet.id, 'saude', undefined]);
      expect(lancamentos.every((l) => !('categoria' in l))).toBe(true);
    });

    it('migra dados da versão 1: cria as categorias e mantém os lançamentos', async () => {
      const lancamentos = [
        { id: 'a', tipo: 'gasto', valor: 440, data: '2026-12-01', descricao: 'Ônibus', criadoEm: '2026-12-01T08:00:00-03:00' },
        { id: 'b', tipo: 'gasto', valor: 1890, data: '2026-12-02', descricao: 'Lanche', criadoEm: '2026-12-02T12:00:00-03:00' },
        { id: 'c', tipo: 'entrada', valor: 50000, data: '2026-12-03', descricao: 'Freela', criadoEm: '2026-12-03T18:00:00-03:00' },
      ];
      const ajuste = { valor: 120000, definidoEm: '2026-11-30T10:00:00-03:00' };
      useGrana.setState({ ...VAZIO, categorias: [] });
      localStorage.setItem('grana:v1', JSON.stringify({ state: { ajuste, contas: [], lancamentos, demo: false }, version: 1 }));

      await useGrana.persist.rehydrate();

      expect(leituraFalhou()).toBe(false);
      expect(useGrana.getState().categorias).toEqual(CATEGORIAS_INICIAIS);
      expect(useGrana.getState().lancamentos).toEqual(lancamentos);
      expect(useGrana.getState().ajuste).toEqual(ajuste);
    });
  });
});

describe('orçamento por categoria', () => {
  it('definirOrcamento grava, troca e tira, sem mexer nos lançamentos', () => {
    useGrana.getState().adicionarLancamento({ tipo: 'gasto', valor: 1890, data: '2026-12-08', descricao: 'Lanche', categoriaId: 'comida' });
    const lancamentos = useGrana.getState().lancamentos;
    const comida = () => useGrana.getState().categorias.find((c) => c.id === 'comida')!;
    useGrana.getState().definirOrcamento('comida', 20000);
    expect(comida().orcamento).toBe(20000);
    useGrana.getState().definirOrcamento('comida', 25000);
    expect(comida().orcamento).toBe(25000);
    useGrana.getState().definirOrcamento('comida', null);
    expect('orcamento' in comida()).toBe(false);
    expect(useGrana.getState().lancamentos).toBe(lancamentos);
  });

  it('zero ou negativo não vira orçamento', () => {
    useGrana.getState().definirOrcamento('comida', 0);
    useGrana.getState().definirOrcamento('mercado', -100);
    expect(useGrana.getState().categorias).toEqual(CATEGORIAS_INICIAIS);
  });

  it('excluir a categoria e desfazer devolve o orçamento', () => {
    useGrana.getState().definirOrcamento('lazer', 8000);
    const lazer = useGrana.getState().categorias.find((c) => c.id === 'lazer')!;
    useGrana.getState().removerCategoria('lazer');
    useGrana.getState().restaurarCategoria(lazer, 3);
    expect(useGrana.getState().categorias.find((c) => c.id === 'lazer')?.orcamento).toBe(8000);
  });

  it('editar nome, ícone ou cor mantém o orçamento', () => {
    useGrana.getState().definirOrcamento('comida', 20000);
    useGrana.getState().editarCategoria('comida', { nome: 'Rango', icone: 'cafe', cor: 'ambar' });
    expect(useGrana.getState().categorias.find((c) => c.id === 'comida')).toMatchObject({ nome: 'Rango', orcamento: 20000 });
  });

  it('dados gravados antes da Fase 4 (sem orçamento) reidratam sem erro', async () => {
    localStorage.setItem('grana:v1', JSON.stringify({ state: { ...VAZIO, categorias: CATEGORIAS_INICIAIS }, version: 2 }));
    await useGrana.persist.rehydrate();
    expect(useGrana.getState().categorias).toEqual(CATEGORIAS_INICIAIS);
    expect(leituraFalhou()).toBe(false);
  });
});

describe('metas de economia (Fase 5)', () => {
  const HOJE = '2026-12-08';
  const meta = () => useGrana.getState().metas[0];

  it('adicionarMeta cria a meta, pendente no mês; sem alvo, a chave não existe', () => {
    useGrana.getState().adicionarMeta({ nome: 'Viagem', valorMensal: 10000 });
    expect(meta()).toMatchObject({ nome: 'Viagem', valorMensal: 10000 });
    expect(meta().id).toBeTruthy();
    expect('alvo' in meta()).toBe(false);
    const { metas, lancamentos } = useGrana.getState();
    expect(metasPendentes(metas, lancamentos, HOJE)).toHaveLength(1);
  });

  it('"Já guardei este mês": registra o guardado antes do saldo, que não muda', () => {
    useGrana.getState().definirSaldo(150000);
    useGrana.getState().adicionarMeta({ nome: 'Viagem', valorMensal: 10000, alvo: 300000 }, { guardadaEm: HOJE });
    const { ajuste, metas, lancamentos } = useGrana.getState();
    expect(saldoAtual(ajuste!, lancamentos, HOJE)).toBe(150000);
    expect(metasPendentes(metas, lancamentos, HOJE)).toEqual([]);
    expect(lancamentos[0]).toMatchObject({ tipo: 'gasto', valor: 10000, data: HOJE, descricao: 'Guardar para Viagem', metaId: metas[0].id });
  });

  it('marcarMetaGuardada tira do saldo e do pendente, sem mudar o disponível', () => {
    // Saldo informado antes: com definirSaldo, o guardado poderia cair no mesmo milissegundo e não sair do saldo.
    useGrana.setState({ ajuste: { valor: 150000, definidoEm: '2026-12-01T10:00:00-03:00' } });
    useGrana.getState().adicionarMeta({ nome: 'Viagem', valorMensal: 10000 });
    const antes = calcularFolego({ ...useGrana.getState(), ajuste: useGrana.getState().ajuste!, hoje: HOJE });
    useGrana.getState().marcarMetaGuardada(meta().id, HOJE);
    const s = useGrana.getState();
    const depois = calcularFolego({ ...s, ajuste: s.ajuste!, hoje: HOJE });
    expect(depois.saldo).toBe(antes.saldo - 10000);
    expect(depois.disponivel).toBe(antes.disponivel);
    expect(totalGuardado(meta().id, s.lancamentos)).toBe(10000);
  });

  it('editarMeta muda a contribuição sem mexer no que já foi guardado; tirar o alvo apaga a chave', () => {
    useGrana.getState().adicionarMeta({ nome: 'Viagem', valorMensal: 10000, alvo: 300000 }, { guardadaEm: HOJE });
    const lancamentos = useGrana.getState().lancamentos;
    useGrana.getState().editarMeta(meta().id, { nome: 'Praia', valorMensal: 15000, alvo: undefined });
    expect(meta()).toMatchObject({ nome: 'Praia', valorMensal: 15000 });
    expect('alvo' in meta()).toBe(false);
    expect(useGrana.getState().lancamentos).toBe(lancamentos);
  });

  it('pularMeta tira a meta do mês; desfazerPulo devolve', () => {
    useGrana.getState().adicionarMeta({ nome: 'Viagem', valorMensal: 10000 });
    useGrana.getState().pularMeta(meta().id, HOJE);
    expect(meta().pulados).toEqual(['2026-12']);
    expect(metasPendentes(useGrana.getState().metas, [], HOJE)).toEqual([]);
    useGrana.getState().pularMeta(meta().id, HOJE);
    expect(meta().pulados).toEqual(['2026-12']);
    useGrana.getState().desfazerPulo(meta().id, HOJE);
    expect('pulados' in meta()).toBe(false);
    expect(metasPendentes(useGrana.getState().metas, [], HOJE)).toHaveLength(1);
  });

  it('removerMeta mantém o histórico; restaurarMeta devolve na mesma posição', () => {
    useGrana.getState().adicionarMeta({ nome: 'Viagem', valorMensal: 10000 }, { guardadaEm: HOJE });
    useGrana.getState().adicionarMeta({ nome: 'Reserva', valorMensal: 5000 });
    const viagem = meta();
    useGrana.getState().removerMeta(viagem.id);
    expect(useGrana.getState().metas.map((m) => m.nome)).toEqual(['Reserva']);
    expect(useGrana.getState().lancamentos).toHaveLength(1);
    useGrana.getState().restaurarMeta(viagem, 0);
    useGrana.getState().restaurarMeta(viagem, 0);
    expect(useGrana.getState().metas.map((m) => m.nome)).toEqual(['Viagem', 'Reserva']);
  });

  it('valores zero ou negativos não criam nem mudam meta', () => {
    useGrana.getState().adicionarMeta({ nome: 'Viagem', valorMensal: 0 });
    expect(useGrana.getState().metas).toEqual([]);
    useGrana.getState().adicionarMeta({ nome: 'Viagem', valorMensal: 10000 });
    useGrana.getState().editarMeta(meta().id, { valorMensal: -5 });
    expect(meta().valorMensal).toBe(10000);
  });

  it('demo e apagar tudo deixam sem metas', () => {
    useGrana.getState().adicionarMeta({ nome: 'Viagem', valorMensal: 10000 });
    useGrana.getState().carregarDemo();
    expect(useGrana.getState().metas).toEqual([]);
    useGrana.getState().adicionarMeta({ nome: 'Viagem', valorMensal: 10000 });
    useGrana.getState().apagarTudo();
    expect(useGrana.getState().metas).toEqual([]);
  });

  it('estado gravado antes das metas (sem a chave) continua abrindo, sem metas', async () => {
    useGrana.setState({ metas: [] });
    localStorage.setItem('grana:v1', JSON.stringify({ state: { ajuste: null, contas: [], lancamentos: [], demo: false, categorias: CATEGORIAS_INICIAIS }, version: 2 }));
    await useGrana.persist.rehydrate();
    expect(useGrana.getState().metas).toEqual([]);
    expect(useGrana.getState().categorias).toEqual(CATEGORIAS_INICIAIS);
  });

  it('as metas são gravadas no aparelho', () => {
    useGrana.getState().adicionarMeta({ nome: 'Viagem', valorMensal: 10000 });
    const gravado = JSON.parse(localStorage.getItem('grana:v1')!);
    expect(gravado.state.metas).toHaveLength(1);
    expect(gravado.version).toBe(3);
  });
});

describe('orçamento sempre maior que zero, também ao criar ou editar a categoria', () => {
  it('orçamento zero ou negativo vira "sem orçamento"', () => {
    const id = useGrana.getState().adicionarCategoria({ nome: 'Pets', icone: 'etiqueta', cor: 'ardosia', orcamento: 0 });
    const pets = () => useGrana.getState().categorias.find((c) => c.id === id)!;
    expect('orcamento' in pets()).toBe(false);
    useGrana.getState().editarCategoria(id, { orcamento: -50 });
    expect('orcamento' in pets()).toBe(false);
    useGrana.getState().editarCategoria(id, { orcamento: 5000 });
    expect(pets().orcamento).toBe(5000);
  });
});

describe('guardar mesmo depois de pular', () => {
  it('guardarMetaPulada desfaz o pulo e registra o guardado do mês', () => {
    useGrana.getState().adicionarMeta({ nome: 'Viagem', valorMensal: 10000 });
    const id = useGrana.getState().metas[0].id;
    useGrana.getState().pularMeta(id, '2026-12-05');
    useGrana.getState().guardarMetaPulada(id, '2026-12-20');
    const { metas, lancamentos } = useGrana.getState();
    expect('pulados' in metas[0]).toBe(false);
    expect(lancamentos).toMatchObject([{ metaId: id, data: '2026-12-20', valor: 10000 }]);
  });
});

describe('marcarMetaGuardada devolve o id do guardado (para o Desfazer)', () => {
  it('devolve o id do lançamento criado; meta inexistente devolve undefined', () => {
    useGrana.getState().adicionarMeta({ nome: 'Viagem', valorMensal: 10000 });
    const metaId = useGrana.getState().metas[0].id;
    const id = useGrana.getState().marcarMetaGuardada(metaId, '2026-12-20');
    expect(useGrana.getState().lancamentos.map((l) => l.id)).toEqual([id]);
    expect(useGrana.getState().marcarMetaGuardada('nao-existe', '2026-12-20')).toBeUndefined();
  });
});

describe('sair do exemplo (issue #3)', () => {
  const meuGasto = { tipo: 'gasto' as const, valor: 1500, data: '2026-12-15', descricao: 'Pão' };

  it('carregarDemo guarda a origem do exemplo (saldo e categorias) e persiste', () => {
    useGrana.getState().carregarDemo();
    const s = useGrana.getState();
    expect(s.origemExemplo).toEqual({ ajuste: s.ajuste, categorias: s.categorias });
    expect(JSON.parse(localStorage.getItem('grana:v1')!).state.origemExemplo).toBeTruthy();
  });

  it('sairDoExemplo(levar): fica só o que é da pessoa, sem saldo e sem o modo de exemplo', () => {
    useGrana.getState().carregarDemo();
    useGrana.getState().adicionarLancamento(meuGasto);
    useGrana.getState().sairDoExemplo(true);
    const s = useGrana.getState();
    expect(s).toMatchObject({ demo: false, origemExemplo: null, ajuste: null, contas: [] });
    expect(s.lancamentos.map((l) => l.descricao)).toEqual(['Pão']);
  });

  it('sairDoExemplo(começar do zero): apaga tudo', () => {
    useGrana.getState().carregarDemo();
    useGrana.getState().adicionarLancamento(meuGasto);
    useGrana.getState().sairDoExemplo(false);
    expect(useGrana.getState()).toMatchObject({ ...VAZIO, origemExemplo: null });
  });

  it('definirSaldo durante o exemplo sai dele: fica o que é da pessoa com o saldo novo', () => {
    useGrana.getState().carregarDemo();
    useGrana.getState().adicionarLancamento(meuGasto);
    useGrana.getState().definirSaldo(80000);
    const s = useGrana.getState();
    expect(s).toMatchObject({ demo: false, origemExemplo: null, contas: [] });
    expect(s.ajuste?.valor).toBe(80000);
    expect(s.lancamentos.map((l) => l.descricao)).toEqual(['Pão']);
    // O gasto registrado antes do saldo novo já está refletido nele: não sai de novo.
    expect(Date.parse(s.lancamentos[0].criadoEm)).toBeLessThanOrEqual(Date.parse(s.ajuste!.definidoEm));
  });

  it('apagarTudo também esquece a origem do exemplo', () => {
    useGrana.getState().carregarDemo();
    useGrana.getState().apagarTudo();
    expect(useGrana.getState().origemExemplo).toBeNull();
  });
});

describe('contas mês a mês (versão 3)', () => {
  afterEach(() => vi.useRealTimers());
  const em = (dia: string) => vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${dia}T12:00:00-03:00`) });
  const ajuste = { valor: 100000, definidoEm: '2026-11-10T10:00:00.000Z' };
  const conta = { id: 'aluguel', descricao: 'Aluguel', valor: 60000, diaVencimento: 30 };

  it('conta nova conta a partir do mês atual; "Já paguei este mês" grava o mês quitado', () => {
    em('2026-12-28');
    useGrana.getState().adicionarConta({ descricao: 'Luz', valor: 100, diaVencimento: 5 }, { pagaEm: '2026-12-05' });
    expect(useGrana.getState().contas[0].desde).toBe('2026-12');
    expect(useGrana.getState().lancamentos[0]).toMatchObject({ mesConta: '2026-12', data: '2026-12-05' });
  });

  it.each([1, 2])('migra da versão %i: contas contam do mês em que a migração roda, sem criar atraso nem perder dados', async (version) => {
    em('2027-01-05');
    const lancamentos = [{ id: 'a', tipo: 'gasto', valor: 440, data: '2026-11-12', descricao: 'Ônibus', criadoEm: '2026-11-12T10:00:00.000Z' }];
    const metas = [{ id: 'viagem', nome: 'Viagem', valorMensal: 100 }];
    localStorage.setItem('grana:v1', JSON.stringify({ state: { ajuste, contas: [conta], metas, lancamentos, demo: false, categorias: version === 1 ? undefined : CATEGORIAS_INICIAIS }, version }));
    await useGrana.persist.rehydrate();
    expect(leituraFalhou()).toBe(false);
    const s = useGrana.getState();
    expect(s.contas).toEqual([{ ...conta, desde: '2027-01' }]);
    expect([s.ajuste, s.metas, s.lancamentos, s.categorias]).toEqual([ajuste, metas, lancamentos, CATEGORIAS_INICIAIS]);
    expect(contasPendentes(s.contas, s.lancamentos, '2027-01-05').map((p) => p.mes)).toEqual(['2027-01']);
    // Gravado já na versão nova: em fevereiro, `desde` continua em janeiro.
    em('2027-02-05');
    await useGrana.persist.rehydrate();
    expect(useGrana.getState().contas[0].desde).toBe('2027-01');
  });
});

describe('foraDoSaldo: o que nunca mexe no saldo', () => {
  afterEach(() => vi.useRealTimers());
  const em = (dia: string) => vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${dia}T12:00:00-03:00`) });

  it('importar um CSV com datas depois do dia do saldo não muda o saldo, nem quando elas chegam, nem com saldo novo', () => {
    em('2026-12-10');
    const s = useGrana.getState();
    s.definirSaldo(100000);
    s.importarLancamentos(['2026-12-05', '2026-12-15', '2026-12-28'].map((data) => ({ tipo: 'gasto', valor: 5000, data, descricao: 'Mercado' })));
    const { ajuste, lancamentos } = useGrana.getState();
    expect(lancamentos.every((l) => l.foraDoSaldo)).toBe(true);
    for (const hoje of ['2026-12-10', '2026-12-15', '2026-12-31']) {
      expect(calcularFolego({ ajuste: ajuste!, contas: [], lancamentos, hoje })).toMatchObject({ saldo: 100000, reservados: 0, disponivel: 100000 });
    }
    em('2026-12-12');
    s.definirSaldo(80000);
    expect(saldoAtual(useGrana.getState().ajuste!, lancamentos, '2026-12-31')).toBe(80000);
  });

  it('a marca não depende de haver saldo: CSV importado antes dele também fica de fora', () => {
    em('2026-12-10');
    useGrana.getState().importarLancamentos([{ tipo: 'gasto', valor: 5000, data: '2026-12-15', descricao: 'Mercado' }]);
    useGrana.getState().definirSaldo(100000);
    const { ajuste, lancamentos } = useGrana.getState();
    expect(saldoAtual(ajuste!, lancamentos, '2026-12-20')).toBe(100000);
  });

  it('"Já paguei este mês", meta já guardada e "Já tinha saído do saldo" levam a marca; pagar e guardar agora, não', () => {
    em('2026-12-10');
    const s = useGrana.getState();
    s.definirSaldo(100000);
    s.adicionarConta({ descricao: 'Luz', valor: 100, diaVencimento: 5 }, { pagaEm: '2026-12-05' });
    s.adicionarMeta({ nome: 'Viagem', valorMensal: 200 }, { guardadaEm: '2026-12-10' });
    const [luz] = useGrana.getState().contas;
    em('2026-12-11');
    s.marcarContaPaga(luz.id, '2026-12-11', { mes: '2026-11', jaSaiuDoSaldo: true });
    s.marcarContaPaga(luz.id, '2026-12-11', { mes: '2026-10' });
    s.marcarMetaGuardada(useGrana.getState().metas[0].id, '2026-12-11');
    const { ajuste, lancamentos } = useGrana.getState();
    expect(lancamentos.map((l) => l.foraDoSaldo)).toEqual([true, true, true, undefined, undefined]);
    expect(saldoAtual(ajuste!, lancamentos, '2026-12-11')).toBe(100000 - 100 - 200);
  });

  it.each([1, 2])('migra da versão %i: só o registrado exatamente 1 ms antes do saldo ganha a marca', async (version) => {
    em('2027-01-05');
    const ajuste = { valor: 100000, definidoEm: '2026-12-10T15:00:00.000Z' };
    const l = (id: string, criadoEm: string) => ({ id, tipo: 'gasto', valor: 440, data: '2026-12-09', descricao: id, criadoEm });
    const lancamentos = [l('csv', '2026-12-10T14:59:59.999Z'), l('antes', '2026-12-10T14:59:59.998Z'), l('junto', '2026-12-10T15:00:00.000Z'), l('depois', '2026-12-11T10:00:00.000Z')];
    localStorage.setItem('grana:v1', JSON.stringify({ state: { ajuste, contas: [], metas: [], lancamentos, demo: false, categorias: CATEGORIAS_INICIAIS }, version }));
    await useGrana.persist.rehydrate();
    const s = useGrana.getState();
    expect(s.lancamentos).toEqual([{ ...lancamentos[0], foraDoSaldo: true }, ...lancamentos.slice(1)]);
    expect(s.ajuste).toEqual(ajuste);
    expect(saldoAtual(s.ajuste!, s.lancamentos, '2027-01-05')).toBe(100000 - 440);
  });

  it('migra sem saldo informado: nada ganha a marca', async () => {
    const lancamentos = [{ id: 'a', tipo: 'gasto', valor: 440, data: '2026-12-09', descricao: 'a', criadoEm: '2026-12-09T10:00:00.000Z' }];
    localStorage.setItem('grana:v1', JSON.stringify({ state: { ajuste: null, contas: [], metas: [], lancamentos, demo: false, categorias: CATEGORIAS_INICIAIS }, version: 2 }));
    await useGrana.persist.rehydrate();
    expect(useGrana.getState().lancamentos).toEqual(lancamentos);
  });
});

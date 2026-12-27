import { describe, expect, it } from 'vitest';
import { CATEGORIAS_INICIAIS } from '@/lib/categorias/catalogo';
import { gerarDemo } from '@/lib/dados/demo';
import { dadosDaPessoa, temAlgoDaPessoa, resumoDaPessoa, type EstadoNoExemplo } from '@/lib/dados/exemplo';
import type { Lancamento } from '@/lib/folego/tipos';

const HOJE = '2026-12-15';
const demo = gerarDemo(HOJE, new Date('2026-12-15T12:00:00-03:00'));
const noExemplo = (mudar: Partial<EstadoNoExemplo> = {}): EstadoNoExemplo => ({
  ...demo,
  metas: [],
  origemExemplo: { ajuste: demo.ajuste, categorias: demo.categorias },
  ...mudar,
});
const meu = (l: Partial<Lancamento> = {}): Lancamento => ({
  id: 'meu-1', tipo: 'gasto', valor: 1500, data: HOJE, descricao: 'Pão', criadoEm: '2026-12-15T13:00:00-03:00', ...l,
});

describe('dadosDaPessoa: o que sai do exemplo com quem tocou em "Levar o que é meu"', () => {
  it('só o exemplo: nada é da pessoa', () => {
    const d = dadosDaPessoa(noExemplo());
    expect(d).toEqual({ ajuste: null, contas: [], metas: [], lancamentos: [], categorias: CATEGORIAS_INICIAIS });
    expect(temAlgoDaPessoa(d)).toBe(false);
  });

  it('o saldo do exemplo nunca vai junto, e o orçamento do exemplo em Comida também não', () => {
    const d = dadosDaPessoa(noExemplo({ lancamentos: [...demo.lancamentos, meu()] }));
    expect(d.ajuste).toBeNull();
    expect('orcamento' in d.categorias.find((c) => c.id === 'comida')!).toBe(false);
    expect(d.lancamentos).toEqual([meu()]);
  });

  it('leva lançamento, CSV importado, conta fixa, meta, categoria nova e orçamento definido pela pessoa', () => {
    const conta = { id: 'luz', descricao: 'Luz', valor: 9000, diaVencimento: 10 };
    const meta = { id: 'viagem', nome: 'Viagem', valorMensal: 10000 };
    const pets = { id: 'pets', nome: 'Pets', icone: 'etiqueta' as const, cor: 'ardosia' as const };
    const categorias = [...demo.categorias.map((c) => (c.id === 'lazer' ? { ...c, orcamento: 5000 } : c)), pets];
    const d = dadosDaPessoa(
      noExemplo({
        contas: [...demo.contas, conta],
        metas: [meta],
        categorias,
        lancamentos: [...demo.lancamentos, meu(), meu({ id: 'csv-1', descricao: 'Do CSV', categoriaId: 'pets' })],
      }),
    );
    expect(d.contas).toEqual([conta]);
    expect(d.metas).toEqual([meta]);
    expect(d.lancamentos.map((l) => l.id)).toEqual(['meu-1', 'csv-1']);
    expect(d.categorias.find((c) => c.id === 'lazer')!.orcamento).toBe(5000);
    expect(d.categorias.at(-1)).toEqual(pets);
    expect(temAlgoDaPessoa(d)).toBe(true);
  });

  it('orçamento do exemplo mudado pela pessoa vai junto', () => {
    const categorias = demo.categorias.map((c) => (c.id === 'comida' ? { ...c, orcamento: 12345 } : c));
    const d = dadosDaPessoa(noExemplo({ categorias }));
    expect(d.categorias.find((c) => c.id === 'comida')!.orcamento).toBe(12345);
    expect(temAlgoDaPessoa(d)).toBe(true);
  });

  it('nenhum lançamento fica ligado ao exemplo; vínculos da pessoa ficam como o app trata fora do exemplo', () => {
    const d = dadosDaPessoa(
      noExemplo({
        lancamentos: [
          ...demo.lancamentos,
          // Pagou uma conta do exemplo: é uma ação sobre o exemplo, e sai com ele.
          meu({ id: 'pagou-demo', descricao: 'Streaming', contaFixaId: 'demo-streaming' }),
          // Guardou numa meta ou pagou uma conta que ela mesma criou e já excluiu: continua guardado e conta paga.
          // Tirar o vínculo faria o lançamento contar como gasto do dia a dia e mudaria o número do dia.
          meu({ id: 'conta-apagada', contaFixaId: 'luz-apagada' }),
          meu({ id: 'meta-apagada', tipo: 'gasto', metaId: 'viagem-apagada' }),
          meu({ id: 'categoria-apagada', categoriaId: 'pets-apagada' }),
        ],
      }),
    );
    expect(d.lancamentos.map((l) => l.id)).toEqual(['conta-apagada', 'meta-apagada', 'categoria-apagada']);
    expect(d.lancamentos.map((l) => l.contaFixaId ?? l.metaId ?? l.categoriaId)).toEqual(['luz-apagada', 'viagem-apagada', 'pets-apagada']);
  });

  it('só ter pago uma conta do exemplo não é dado da pessoa: sai direto', () => {
    const d = dadosDaPessoa(noExemplo({ lancamentos: [...demo.lancamentos, meu({ contaFixaId: 'demo-streaming' })] }));
    expect(temAlgoDaPessoa(d)).toBe(false);
  });

  it('exemplo gravado antes desta versão: o saldo informado depois do exemplo é da pessoa e vai junto', () => {
    // Antes desta versão, informar o saldo no exemplo não saía dele, e a origem do exemplo não era gravada.
    const ajuste = { valor: 50000, definidoEm: '2026-12-15T14:00:00-03:00' };
    const d = dadosDaPessoa(noExemplo({ ajuste, origemExemplo: null }));
    expect(d.ajuste).toEqual(ajuste);
    expect(temAlgoDaPessoa(d)).toBe(true);
  });

  it('exemplo gravado antes desta versão (sem a origem): sai o orçamento de Comida, que era do exemplo', () => {
    const d = dadosDaPessoa(noExemplo({ origemExemplo: null }));
    expect(d.ajuste).toBeNull();
    expect(d.categorias).toEqual(CATEGORIAS_INICIAIS);
  });
});

describe('dadosDaPessoa: exemplo legado sem nenhum lançamento do exemplo', () => {
  it('não dá para saber de quem é o saldo: ele fica, porque o do exemplo nunca vai junto', () => {
    expect(dadosDaPessoa(noExemplo({ lancamentos: [], origemExemplo: null })).ajuste).toBeNull();
  });
});

describe('resumoDaPessoa: o que o aviso diz que é da pessoa', () => {
  it('conta e junta com "e"', () => {
    const d = dadosDaPessoa(
      noExemplo({
        lancamentos: [...demo.lancamentos, meu(), meu({ id: 'meu-2' })],
        metas: [{ id: 'm', nome: 'Viagem', valorMensal: 100 }],
        categorias: demo.categorias.map((c) => (c.id === 'lazer' ? { ...c, nome: 'Rolê' } : c)),
      }),
    );
    expect(resumoDaPessoa(d)).toBe('2 lançamentos, 1 meta e mudanças nas categorias');
  });
  it('singular e um item só', () => {
    expect(resumoDaPessoa(dadosDaPessoa(noExemplo({ contas: [...demo.contas, { id: 'luz', descricao: 'Luz', valor: 1, diaVencimento: 1 }] })))).toBe('1 conta fixa');
  });
});

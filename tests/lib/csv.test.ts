import { describe, expect, it } from 'vitest';
import { decodificarCSV, exportarCSV, importarCSV, LIMITE_CATEGORIAS_NOVAS } from '@/lib/csv';
import type { Lancamento } from '@/lib/folego/tipos';
import { CATEGORIAS_INICIAIS } from '@/lib/categorias/catalogo';

const BOM = '﻿';
let seq = 0;
const lanc = (data: string, tipo: Lancamento['tipo'], valor: number, descricao: string): Lancamento => ({
  id: `l${++seq}`,
  tipo,
  valor,
  data,
  descricao,
  criadoEm: '2026-12-08T12:00:00.000Z',
});

describe('exportarCSV', () => {
  it('exporta no formato v2, com a categoria pelo nome (vazia em entradas)', () => {
    const gasto = { ...lanc('2026-12-08', 'gasto', 4590, 'Mercado; feira'), categoriaId: 'mercado' };
    const semCategoria = lanc('2026-12-07', 'gasto', 440, 'Chaveiro');
    const entrada = lanc('2026-12-06', 'entrada', 35000, 'Freela');
    expect(exportarCSV([gasto, semCategoria, entrada], CATEGORIAS_INICIAIS)).toBe(
      `${BOM}data;tipo;descricao;valor;categoria\r\n` +
        `2026-12-08;gasto;"Mercado; feira";45,90;Mercado\r\n` +
        `2026-12-07;gasto;Chaveiro;4,40;Outros\r\n` +
        `2026-12-06;entrada;Freela;350,00;\r\n`,
    );
  });

  it('exporta só o cabeçalho quando não há lançamentos', () => {
    expect(exportarCSV([], CATEGORIAS_INICIAIS)).toBe(`${BOM}data;tipo;descricao;valor;categoria\r\n`);
  });
});

describe('importarCSV', () => {
  it('ida e volta preserva data, tipo, valor e descrição', () => {
    const ls = [lanc('2026-12-08', 'gasto', 123456, 'Aluguel "quarto"'), lanc('2026-12-01', 'entrada', 150000, 'Freela')];
    expect(importarCSV(exportarCSV(ls), []).validas).toEqual(
      ls.map(({ data, tipo, valor, descricao }) => ({ data, tipo, valor, descricao })),
    );
  });

  it('aceita planilha brasileira', () => {
    const r = importarCSV(
      `${BOM}Data;Tipo;Descrição;Valor\r\n08/12/2026;gasto;Ônibus;4,40\r\n01/12/2026;entrada;Bico;1.200,00\r\n`,
      [],
    );
    expect(r.erros).toEqual([]);
    expect(r.validas.map((v) => [v.data, v.valor])).toEqual([
      ['2026-12-08', 440],
      ['2026-12-01', 120000],
    ]);
  });

  it('aceita separador vírgula com valor entre aspas', () => {
    expect(importarCSV('data,tipo,descricao,valor\n2026-12-08,gasto,Lanche,"12,50"\n', []).validas[0].valor).toBe(1250);
  });

  it('relata linhas inválidas sem derrubar as válidas', () => {
    const r = importarCSV(
      'data;tipo;descricao;valor\n2026-12-08;gasto;ok;10,00\n31/02/2026;gasto;x;1\n2026-12-08;compra;x;1\n2026-12-08;gasto;x;abc\n',
      [],
    );
    expect(r.validas).toHaveLength(1);
    expect(r.erros).toEqual([
      { linha: 3, mensagem: 'Data inválida: 31/02/2026' },
      { linha: 4, mensagem: 'Tipo deve ser "gasto" ou "entrada"' },
      { linha: 5, mensagem: 'Valor inválido: abc' },
    ]);
  });

  it('cabeçalho errado vira um erro só, na linha 1', () => {
    expect(importarCSV('foo;bar\n1;2\n', []).erros).toEqual([
      { linha: 1, mensagem: 'Cabeçalho esperado: data;tipo;descricao;valor (a coluna categoria é opcional)' },
    ]);
  });

  it('arquivo vazio vira erro de cabeçalho', () => {
    expect(importarCSV('', []).erros).toEqual([{ linha: 1, mensagem: 'Cabeçalho esperado: data;tipo;descricao;valor (a coluna categoria é opcional)' }]);
  });

  it('não duplica ao reimportar', () => {
    const csv = exportarCSV([lanc('2026-12-08', 'gasto', 4590, 'Mercado')]);
    const r = importarCSV(csv, [lanc('2026-12-08', 'gasto', 4590, ' mercado ')]);
    expect(r.validas).toEqual([]);
    expect(r.duplicadas).toBe(1);
  });

  it('compras iguais no mesmo dia são reais: ida e volta de ônibus entram as duas', () => {
    const r = importarCSV('data;tipo;descricao;valor\n2026-12-08;gasto;Ônibus;4,40\n2026-12-08;gasto;ônibus;4,40\n', []);
    expect(r.validas).toHaveLength(2);
    expect(r.duplicadas).toBe(0);
  });

  it('deduplica por contagem: só entra o que passa do que já existe', () => {
    const csv = 'data;tipo;descricao;valor\n2026-12-08;gasto;Ônibus;4,40\n2026-12-08;gasto;Ônibus;4,40\n2026-12-08;gasto;Ônibus;4,40\n';
    const r = importarCSV(csv, [lanc('2026-12-08', 'gasto', 440, 'Ônibus'), lanc('2026-12-08', 'gasto', 440, 'ônibus')]);
    expect(r.validas).toHaveLength(1);
    expect(r.duplicadas).toBe(2);
  });

  it('ignora linhas em branco no fim', () => {
    expect(importarCSV('data;tipo;descricao;valor\n2026-12-08;gasto;a;1\n\n\n', []).erros).toEqual([]);
  });

  it('linha com colunas faltando vira erro com o número da linha', () => {
    const r = importarCSV('data;tipo;descricao;valor\n2026-12-08;gasto\n', []);
    expect(r.erros).toEqual([{ linha: 2, mensagem: 'Linha incompleta: esperado 4 colunas' }]);
  });
});

describe('decodificarCSV', () => {
  it('lê UTF-8', () => {
    expect(decodificarCSV(new TextEncoder().encode('Descrição;Açaí').buffer)).toBe('Descrição;Açaí');
  });

  it('lê Windows-1252 (padrão do Excel em português)', () => {
    // "Descrição;Açaí" em Windows-1252: ç = 0xE7, ã = 0xE3, í = 0xED
    const bytes = new Uint8Array([0x44, 0x65, 0x73, 0x63, 0x72, 0x69, 0xe7, 0xe3, 0x6f, 0x3b, 0x41, 0xe7, 0x61, 0xed]);
    expect(decodificarCSV(bytes.buffer)).toBe('Descrição;Açaí');
  });
});

describe('importarCSV › categoria (v2)', () => {
  const CAB = 'data;tipo;descricao;valor;categoria\n';
  const ler = (corpo: string) => importarCSV(CAB + corpo, [], CATEGORIAS_INICIAIS);

  it('arquivo v1, sem a coluna: os gastos entram sem categoria (Outros)', () => {
    const r = importarCSV('data;tipo;descricao;valor\n2026-12-08;gasto;Lanche;18,90\n', [], CATEGORIAS_INICIAIS);
    expect(r.validas).toEqual([{ data: '2026-12-08', tipo: 'gasto', valor: 1890, descricao: 'Lanche' }]);
    expect(r.categoriasNovas).toEqual([]);
  });

  it('casa o nome sem diferenciar maiúsculas e acentos, sem criar duplicata', () => {
    const r = ler('2026-12-08;gasto;Farmácia;23,49;saude\n2026-12-08;gasto;Lanche;18,90;COMIDA\n');
    expect(r.validas.map((v) => v.categoria)).toEqual(['Saúde', 'Comida']);
    expect(r.categoriasNovas).toEqual([]);
  });

  it('categoria vazia vai para Outros; entrada ignora a categoria', () => {
    const r = ler('2026-12-08;gasto;Chaveiro;10,00;\n2026-12-08;entrada;Freela;350,00;Comida\n');
    expect(r.validas.map((v) => v.categoria)).toEqual([undefined, undefined]);
  });

  it('nome desconhecido vira uma categoria nova, uma vez só', () => {
    const r = ler('2026-12-01;gasto;Ração;50,00;Pet\n2026-12-02;gasto;Banho;40,00;pet\n2026-12-03;gasto;Vacina;90,00;PET\n');
    expect(r.categoriasNovas).toEqual(['Pet']);
    expect(r.validas.map((v) => v.categoria)).toEqual(['Pet', 'Pet', 'Pet']);
  });

  it('cria no máximo 20 categorias novas; o resto entra em Outros, com aviso', () => {
    const corpo = Array.from({ length: 23 }, (_, i) => `2026-12-08;gasto;Item ${i};1,00;Nova ${i}\n`).join('');
    const r = ler(corpo);
    expect(r.categoriasNovas).toHaveLength(LIMITE_CATEGORIAS_NOVAS);
    expect(LIMITE_CATEGORIAS_NOVAS).toBe(20);
    expect(r.categoriasForaDoLimite).toBe(3);
    expect(r.validas.slice(20).map((v) => v.categoria)).toEqual([undefined, undefined, undefined]);
  });

  it('nome com mais de 24 caracteres é cortado no limite', () => {
    const r = ler('2026-12-08;gasto;x;1,00;Uma categoria com nome longo demais\n');
    expect(r.categoriasNovas).toEqual(['Uma categoria com nome l']);
  });

  it('ida e volta preserva a categoria de cada gasto', () => {
    const ls = [
      { ...lanc('2026-12-08', 'gasto', 440, 'Ônibus'), categoriaId: 'transporte' },
      { ...lanc('2026-12-07', 'gasto', 1890, 'Lanche'), categoriaId: 'comida' },
    ];
    const r = importarCSV(exportarCSV(ls, CATEGORIAS_INICIAIS), [], CATEGORIAS_INICIAIS);
    expect(r.validas.map((v) => v.categoria)).toEqual(['Transporte', 'Comida']);
  });

  it('"Outros" no arquivo é a categoria fixa, mesmo renomeada no aparelho', () => {
    const renomeada = CATEGORIAS_INICIAIS.map((c) => (c.id === 'outros' ? { ...c, nome: 'Diversos' } : c));
    const r = importarCSV(`${CAB}2026-12-08;gasto;Chaveiro;5,00;Outros\n2026-12-08;gasto;Cola;2,00;diversos\n`, [], renomeada);
    expect(r.categoriasNovas).toEqual([]);
    expect(r.validas.map((v) => v.categoria)).toEqual([undefined, undefined]);
  });

  it('uma categoria comum que a pessoa chamou de "Outros" tem prioridade', () => {
    const categorias = [
      ...CATEGORIAS_INICIAIS.map((c) => (c.id === 'outros' ? { ...c, nome: 'Diversos' } : c)),
      { id: 'minha', nome: 'Outros', icone: 'etiqueta' as const, cor: 'azul' as const },
    ];
    const r = importarCSV(`${CAB}2026-12-08;gasto;Chaveiro;5,00;outros\n`, [], categorias);
    expect(r.validas[0].categoria).toBe('Outros');
  });

  it('pagamento de conta fixa sai com a categoria vazia', () => {
    const aluguel = { ...lanc('2026-12-05', 'gasto', 80000, 'Aluguel'), contaFixaId: 'aluguel' };
    expect(exportarCSV([aluguel], CATEGORIAS_INICIAIS)).toContain('2026-12-05;gasto;Aluguel;800,00;\r\n');
  });
});


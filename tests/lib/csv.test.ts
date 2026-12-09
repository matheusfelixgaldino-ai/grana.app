import { describe, expect, it } from 'vitest';
import { exportarCSV, importarCSV } from '@/lib/csv';
import type { Lancamento } from '@/lib/folego/tipos';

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
  it('exporta no formato v1', () => {
    expect(exportarCSV([lanc('2026-12-08', 'gasto', 4590, 'Mercado; feira')])).toBe(
      `${BOM}data;tipo;descricao;valor\r\n2026-12-08;gasto;"Mercado; feira";45,90\r\n`,
    );
  });

  it('exporta só o cabeçalho quando não há lançamentos', () => {
    expect(exportarCSV([])).toBe(`${BOM}data;tipo;descricao;valor\r\n`);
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
      { linha: 1, mensagem: 'Cabeçalho esperado: data;tipo;descricao;valor' },
    ]);
  });

  it('arquivo vazio vira erro de cabeçalho', () => {
    expect(importarCSV('', []).erros).toEqual([{ linha: 1, mensagem: 'Cabeçalho esperado: data;tipo;descricao;valor' }]);
  });

  it('não duplica ao reimportar', () => {
    const csv = exportarCSV([lanc('2026-12-08', 'gasto', 4590, 'Mercado')]);
    const r = importarCSV(csv, [lanc('2026-12-08', 'gasto', 4590, ' mercado ')]);
    expect(r.validas).toEqual([]);
    expect(r.duplicadas).toBe(1);
  });

  it('conta repetidas dentro do próprio arquivo', () => {
    const r = importarCSV('data;tipo;descricao;valor\n2026-12-08;gasto;Café;7,50\n2026-12-08;gasto;café;7,50\n', []);
    expect(r.validas).toHaveLength(1);
    expect(r.duplicadas).toBe(1);
  });

  it('ignora linhas em branco no fim', () => {
    expect(importarCSV('data;tipo;descricao;valor\n2026-12-08;gasto;a;1\n\n\n', []).erros).toEqual([]);
  });

  it('linha com colunas faltando vira erro com o número da linha', () => {
    const r = importarCSV('data;tipo;descricao;valor\n2026-12-08;gasto\n', []);
    expect(r.erros).toEqual([{ linha: 2, mensagem: 'Linha incompleta: esperado 4 colunas' }]);
  });
});

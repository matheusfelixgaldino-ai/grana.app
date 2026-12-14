import { describe, expect, it } from 'vitest';
import { decodificarCSV, exportarCSV, importarCSV } from '@/lib/csv';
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

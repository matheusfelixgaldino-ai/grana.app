import { describe, it, expect } from 'vitest';
import { CATEGORIAS_INICIAIS, ICONES, ID_OUTROS, TONS } from '@/lib/categorias/catalogo';
import { categoriaDe, normalizarNome, sugerirCategoria, validarNome } from '@/lib/categorias/regras';
import type { Lancamento } from '@/lib/folego/tipos';

const gasto = (p: Partial<Lancamento>): Lancamento => ({
  id: Math.random().toString(36),
  tipo: 'gasto',
  valor: 100,
  data: '2026-12-08',
  descricao: 'x',
  criadoEm: '2026-12-08T10:00:00-03:00',
  ...p,
});

const porId = (id: string) => CATEGORIAS_INICIAIS.find((c) => c.id === id)!;

describe('catálogo', () => {
  it('tem as 8 categorias iniciais com ids estáveis, Outros por último', () => {
    expect(CATEGORIAS_INICIAIS.map((c) => c.id)).toEqual([
      'comida', 'mercado', 'transporte', 'lazer', 'saude', 'estudos', 'compras', 'outros',
    ]);
    expect(CATEGORIAS_INICIAIS.map((c) => c.nome)).toEqual([
      'Comida', 'Mercado', 'Transporte', 'Lazer', 'Saúde', 'Estudos', 'Compras', 'Outros',
    ]);
    expect(ID_OUTROS).toBe('outros');
  });

  it('todo ícone e tom das categorias iniciais existe no catálogo', () => {
    for (const c of CATEGORIAS_INICIAIS) {
      expect(ICONES[c.icone]).toBeDefined();
      expect(TONS[c.cor]).toBeDefined();
    }
  });

  it('oferece cerca de 20 ícones, todos componentes SVG com nome em pt-BR e sem emoji', () => {
    const chaves = Object.keys(ICONES);
    expect(chaves.length).toBeGreaterThanOrEqual(18);
    expect(chaves.length).toBeLessThanOrEqual(24);
    const emoji = /\p{Extended_Pictographic}/u;
    for (const { Icone, nome } of Object.values(ICONES)) {
      expect(Icone).toBeTruthy();
      expect(nome.trim()).not.toBe('');
      expect(emoji.test(nome)).toBe(false);
    }
    for (const c of CATEGORIAS_INICIAIS) expect(emoji.test(c.nome)).toBe(false);
  });

  it('nomeia os cinco tons', () => {
    expect(Object.values(TONS).map((t) => t.nome)).toEqual(['Âmbar', 'Oliva', 'Azul', 'Magenta', 'Ardósia']);
  });
});

describe('categoriaDe', () => {
  it('gasto sem categoriaId conta como Outros', () => {
    expect(categoriaDe(gasto({}), CATEGORIAS_INICIAIS).id).toBe('outros');
  });

  it('gasto de uma categoria excluída conta como Outros', () => {
    const semLazer = CATEGORIAS_INICIAIS.filter((c) => c.id !== 'lazer');
    expect(categoriaDe(gasto({ categoriaId: 'lazer' }), semLazer).id).toBe('outros');
  });

  it('gasto com categoria válida devolve a própria categoria', () => {
    expect(categoriaDe(gasto({ categoriaId: 'transporte' }), CATEGORIAS_INICIAIS)).toBe(porId('transporte'));
  });
});

describe('normalizarNome', () => {
  it('ignora espaços nas pontas, maiúsculas e acentos', () => {
    expect(normalizarNome('  Saúde ')).toBe('saude');
    expect(normalizarNome('ÔNIBUS')).toBe('onibus');
  });
});

describe('validarNome', () => {
  it('nome vazio', () => {
    expect(validarNome('   ', CATEGORIAS_INICIAIS)).toBe('Dê um nome à categoria');
  });

  it('mais de 24 caracteres', () => {
    expect(validarNome('a'.repeat(24), CATEGORIAS_INICIAIS)).toBeNull();
    expect(validarNome('a'.repeat(25), CATEGORIAS_INICIAIS)).toBe('Use até 24 caracteres');
  });

  it('nome repetido, sem diferenciar maiúsculas e acentos', () => {
    expect(validarNome('comida', CATEGORIAS_INICIAIS)).toBe('Já existe uma categoria com esse nome');
    expect(validarNome('SAUDE', CATEGORIAS_INICIAIS)).toBe('Já existe uma categoria com esse nome');
  });

  it('o próprio nome vale ao editar', () => {
    expect(validarNome('Comida', CATEGORIAS_INICIAIS, 'comida')).toBeNull();
  });
});

describe('sugerirCategoria', () => {
  const ls = [
    gasto({ descricao: 'Ônibus', categoriaId: 'lazer', criadoEm: '2026-12-01T10:00:00-03:00' }),
    gasto({ descricao: 'ônibus', categoriaId: 'transporte', criadoEm: '2026-12-05T10:00:00-03:00' }),
    gasto({ descricao: 'Ônibus', categoriaId: 'compras', criadoEm: '2026-12-03T10:00:00-03:00' }),
    gasto({ tipo: 'entrada', descricao: 'Pix', criadoEm: '2026-12-06T10:00:00-03:00' }),
  ];

  it('devolve a categoria do último gasto com a mesma descrição', () => {
    expect(sugerirCategoria('  ONIBUS ', ls, CATEGORIAS_INICIAIS)).toBe('transporte');
  });

  it('sem correspondência, ou descrição vazia, não sugere', () => {
    expect(sugerirCategoria('Cinema', ls, CATEGORIAS_INICIAIS)).toBeNull();
    expect(sugerirCategoria('  ', ls, CATEGORIAS_INICIAIS)).toBeNull();
  });

  it('ignora entradas', () => {
    expect(sugerirCategoria('pix', ls, CATEGORIAS_INICIAIS)).toBeNull();
  });

  it('não sugere uma categoria que não existe mais', () => {
    const semTransporte = CATEGORIAS_INICIAIS.filter((c) => c.id !== 'transporte');
    expect(sugerirCategoria('Ônibus', ls, semTransporte)).toBeNull();
  });

  it('histórico importado (mesmo criadoEm): vale o gasto de data mais recente, em qualquer ordem', () => {
    const uber = [
      gasto({ descricao: 'Uber', categoriaId: 'lazer', data: '2026-10-05' }),
      gasto({ descricao: 'Uber', categoriaId: 'transporte', data: '2026-12-05' }),
    ];
    expect(sugerirCategoria('Uber', uber, CATEGORIAS_INICIAIS)).toBe('transporte');
    expect(sugerirCategoria('Uber', [...uber].reverse(), CATEGORIAS_INICIAIS)).toBe('transporte');
  });

  it('mesmo criadoEm e mesma data: vale o último da lista', () => {
    const uber = [gasto({ descricao: 'Uber', categoriaId: 'lazer' }), gasto({ descricao: 'Uber', categoriaId: 'transporte' })];
    expect(sugerirCategoria('Uber', uber, CATEGORIAS_INICIAIS)).toBe('transporte');
  });

  it('pagamento de conta fixa não apaga a sugestão', () => {
    const academia = [
      gasto({ descricao: 'Academia', categoriaId: 'saude', criadoEm: '2026-12-01T10:00:00-03:00' }),
      gasto({ descricao: 'Academia', contaFixaId: 'academia', criadoEm: '2026-12-05T10:00:00-03:00' }),
    ];
    expect(sugerirCategoria('Academia', academia, CATEGORIAS_INICIAIS)).toBe('saude');
  });
});

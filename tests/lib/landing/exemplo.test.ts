import { describe, expect, it } from 'vitest';
import { decidirExemplo, ROTA_EXEMPLO } from '@/lib/landing/exemplo';

describe('decidirExemplo', () => {
  it('sem dados, ?exemplo carrega o demo e limpa a URL', () => {
    expect(decidirExemplo('?exemplo', false)).toEqual({ carregar: true, limpar: true });
  });
  it('com dados da pessoa, nunca troca pelo demo, mas limpa a URL', () => {
    expect(decidirExemplo('?exemplo', true)).toEqual({ carregar: false, limpar: true });
  });
  it('sem o parâmetro, não faz nada', () => {
    expect(decidirExemplo('', false)).toEqual({ carregar: false, limpar: false });
    expect(decidirExemplo('?categoria=comida', false)).toEqual({ carregar: false, limpar: false });
  });
  it('a rota do botão da apresentação usa o parâmetro', () => {
    expect(decidirExemplo(new URL(ROTA_EXEMPLO, 'http://x').search, false).carregar).toBe(true);
  });
});

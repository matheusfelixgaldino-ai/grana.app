/**
 * Pastas de src/app que viram segmento de URL fora de um grupo. Grupos "(x)" e pastas privadas "_x"
 * não são rotas; o resto (inclusive "@slot" e "[param]") é.
 */
export function pastasDeRotaSoltas(pastas: string[]): string[] {
  return pastas.filter((p) => !/^\(.+\)$/.test(p) && !p.startsWith('_'));
}

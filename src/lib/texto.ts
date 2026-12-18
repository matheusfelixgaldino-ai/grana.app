/** Encurta o texto com reticências: num aviso, o que vem depois do nome ("removido") não pode sumir. */
export function encurtar(texto: string, limite = 40): string {
  const letras = [...texto];
  return letras.length <= limite ? texto : `${letras.slice(0, limite - 1).join('').trimEnd()}…`;
}

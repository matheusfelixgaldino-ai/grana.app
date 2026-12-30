/** O iOS Safari ainda lê o arquivo depois do clique: liberar o link na hora aborta o download. */
export const DEMORA_LIBERAR_DOWNLOAD_MS = 10_000;

/** Entrega um arquivo à pessoa, pelo navegador. */
export function baixar(nome: string, conteudo: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: `${tipo};charset=utf-8` }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.hidden = true;
  // Na página no momento do clique: algumas versões do Safari ignoram clique em link solto.
  document.body.append(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, DEMORA_LIBERAR_DOWNLOAD_MS);
}

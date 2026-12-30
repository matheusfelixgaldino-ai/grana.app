import { act } from '@testing-library/react';

const CHAVE = 'grana:v1';
type Estado = Record<string, unknown> & { lancamentos: { id: string }[] };

/** O que está gravado no aparelho. */
export const gravado = (): Estado => JSON.parse(localStorage.getItem(CHAVE)!).state;

/** Outra aba grava: muda o localStorage por fora do app. Sem `avisar`, o evento `storage` ainda não chegou aqui. */
export function outraAbaGrava(mudar: (s: Estado) => Partial<Estado>, { avisar = true } = {}) {
  const antes = localStorage.getItem(CHAVE)!;
  const { state, version } = JSON.parse(antes);
  const depois = JSON.stringify({ state: { ...state, ...mudar(state) }, version });
  localStorage.setItem(CHAVE, depois);
  if (avisar) act(() => void window.dispatchEvent(new StorageEvent('storage', { key: CHAVE, oldValue: antes, newValue: depois })));
}

export const gasto = (id: string, descricao = id, extra: object = {}) => ({
  id, tipo: 'gasto' as const, valor: 1000, data: '2026-12-08', descricao, criadoEm: '2026-12-08T09:00:00-03:00', ...extra,
});

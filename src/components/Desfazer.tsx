'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

/** Tempo do aviso na tela. Pausa enquanto o ponteiro ou o foco estão nele (WCAG 2.2.1). */
export const DURACAO_DESFAZER_MS = 6000;

interface Oferta {
  id: number;
  mensagem: string;
  desfazer(): void;
}

const Contexto = createContext<((mensagem: string, desfazer: () => void) => void) | null>(null);

/** Remove na hora e oferece "Desfazer" por alguns segundos, no lugar de um diálogo de confirmação. */
export function useDesfazer() {
  const oferecer = useContext(Contexto);
  if (!oferecer) throw new Error('useDesfazer precisa de <DesfazerProvider>');
  return oferecer;
}

export function DesfazerProvider({ children }: { children: ReactNode }) {
  const [oferta, setOferta] = useState<Oferta | null>(null);
  const [pausado, setPausado] = useState(false);
  const seq = useRef(0);

  const oferecer = useCallback((mensagem: string, desfazer: () => void) => {
    seq.current += 1;
    setPausado(false);
    setOferta({ id: seq.current, mensagem, desfazer });
  }, []);

  useEffect(() => {
    if (!oferta || pausado) return;
    const t = setTimeout(() => setOferta(null), DURACAO_DESFAZER_MS);
    return () => clearTimeout(t);
  }, [oferta, pausado]);

  return (
    <Contexto.Provider value={oferecer}>
      {children}
      <div
        role="status"
        aria-label="Aviso"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 flex justify-center px-4"
      >
        {oferta && (
          <div
            key={oferta.id}
            onMouseEnter={() => setPausado(true)}
            onMouseLeave={() => setPausado(false)}
            onFocus={() => setPausado(true)}
            onBlur={() => setPausado(false)}
            className="pointer-events-auto flex w-full max-w-[448px] items-center justify-between gap-3 rounded-[14px] bg-texto py-2 pl-4 pr-2 text-fundo shadow-[0_-8px_32px_rgba(42,20,51,0.12)]"
          >
            <span className="min-w-0 truncate">{oferta.mensagem}</span>
            <button
              type="button"
              onClick={() => {
                oferta.desfazer();
                setOferta(null);
              }}
              className="min-h-12 shrink-0 rounded-full px-4 font-semibold underline-offset-4 hover:underline"
            >
              Desfazer
            </button>
          </div>
        )}
      </div>
    </Contexto.Provider>
  );
}

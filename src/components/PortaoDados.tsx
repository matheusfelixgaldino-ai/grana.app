'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FileWarning, LockKeyhole } from 'lucide-react';
import { botaoPrimario, botaoSecundario, tituloTela } from '@/components/estilos';
import { useGrana } from '@/lib/dados/store';
import { useArmazenamento } from '@/lib/dados/useHidratado';
import { useSincronia } from '@/lib/dados/useSincronia';

/**
 * Só deixa o app aparecer se o armazenamento do navegador funciona. Sem isso, a tela ficaria
 * presa em "Carregando…" (dados corrompidos) ou quebraria (armazenamento bloqueado).
 */
export function PortaoDados({ children }: { children: ReactNode }) {
  const estado = useArmazenamento();
  useSincronia();
  if (estado === 'bloqueado' || estado === 'ilegivel') return <ErroArmazenamento tipo={estado} />;
  return <>{children}</>;
}

function ErroArmazenamento({ tipo }: { tipo: 'bloqueado' | 'ilegivel' }) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const manter = useRef<HTMLButtonElement>(null);
  const [confirmando, setConfirmando] = useState(false);
  const Icone = tipo === 'bloqueado' ? LockKeyhole : FileWarning;

  // A tela substitui o app inteiro: o foco vai para o título, e o leitor de tela começa por ele.
  useEffect(() => titulo.current?.focus(), []);
  useEffect(() => {
    if (confirmando) manter.current?.focus();
  }, [confirmando]);

  function tentarDeNovo() {
    if (tipo === 'bloqueado') window.location.reload();
    else void useGrana.persist.rehydrate();
  }

  function apagar() {
    useGrana.persist.clearStorage();
    void useGrana.persist.rehydrate();
  }

  return (
    <main
      aria-labelledby="erro-armazenamento"
      className="mx-auto flex w-full max-w-[480px] flex-col gap-6 px-6 pb-[calc(3rem+env(safe-area-inset-bottom))] pt-12 md:max-w-[560px] md:px-8"
    >
      <span className="flex size-14 items-center justify-center rounded-full bg-secundario-fundo text-secundario-texto">
        <Icone size={26} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-3">
        <h1 id="erro-armazenamento" ref={titulo} tabIndex={-1} className={`${tituloTela} outline-none`}>
          Não conseguimos acessar seus dados neste navegador
        </h1>
        {tipo === 'bloqueado' ? (
          <>
            <p>O grana guarda tudo só neste aparelho, no armazenamento do navegador, e ele está bloqueado agora.</p>
            <p className="text-texto-suave">Para liberar:</p>
            <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-acao">
              <li>Se esta for uma aba anônima, abra o grana numa aba normal.</li>
              <li>Nas configurações do navegador, permita que este site salve dados (cookies e dados de sites).</li>
            </ul>
          </>
        ) : (
          <>
            <p>Os dados salvos aqui estão corrompidos e não dá para lê-los.</p>
            <p className="text-texto-suave">
              Se você exportou um CSV antes, dá para recuperar tudo: comece do zero e importe o arquivo em Ajustes.
            </p>
          </>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <button type="button" onClick={tentarDeNovo} className={botaoPrimario}>
          Tentar de novo
        </button>
        {tipo === 'ilegivel' &&
          (confirmando ? (
            <div className="flex flex-col gap-3 rounded-[22px] bg-superficie p-5">
              <p className="font-semibold">Isso apaga os dados ilegíveis deste navegador. Não dá para desfazer.</p>
              <button
                type="button"
                onClick={apagar}
                className="inline-flex min-h-[3.25rem] w-full items-center justify-center rounded-full py-2 text-center leading-tight bg-apertado-tint px-6 font-semibold text-apertado-ink"
              >
                Apagar e começar do zero
              </button>
              <button ref={manter} type="button" onClick={() => setConfirmando(false)} className={botaoSecundario}>
                Manter
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmando(true)}
              className="min-h-12 self-center px-2 font-semibold text-apertado-ink underline-offset-4 hover:underline"
            >
              Apagar dados deste navegador
            </button>
          ))}
      </div>
    </main>
  );
}

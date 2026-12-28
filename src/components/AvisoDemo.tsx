'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { useGrana } from '@/lib/dados/store';
import { useHidratado } from '@/lib/dados/useHidratado';
import { ScriptAntesDaPintura } from '@/components/ScriptAntesDaPintura';
import { larguraInicio } from '@/components/estilos';
import { PARAM_EXEMPLO } from '@/lib/landing/exemplo';
import { dadosDaPessoa, resumoDaPessoa, temAlgoDaPessoa } from '@/lib/dados/exemplo';

const acao = 'inline-flex min-h-11 items-center font-semibold underline underline-offset-4';
const pilula = 'inline-flex min-h-11 items-center justify-center rounded-full px-5 font-semibold transition-colors duration-150 motion-reduce:transition-none';

/** Só lê: mostra o lugar da faixa se o exemplo está gravado ou se o endereço o pede e ainda não há nada gravado. */
const SCRIPT_LUGAR = `(function(){try{var s=localStorage.getItem('grana:v1');if(s?JSON.parse(s).state.demo:new URLSearchParams(location.search).has('${PARAM_EXEMPLO}'))document.getElementById('lugar-da-faixa').hidden=false}catch(e){}})()`;

/** Antes de ler os dados, a faixa já ocupa o seu lugar, vazia: o cabeçalho não desce quando ela aparece. */
function LugarDaFaixa() {
  return (
    <>
      <div id="lugar-da-faixa" hidden suppressHydrationWarning aria-hidden="true" className="bg-secundario-fundo">
        <div className={`${larguraInicio} invisible flex flex-wrap items-center justify-between gap-x-4 py-1 text-sm font-semibold`}>
          <span className="flex min-h-11 items-center gap-2">
            <FlaskConical size={16} />
            Você está vendo dados de exemplo
          </span>
          <span className="inline-flex min-h-11 items-center">Começar com meus dados</span>
        </div>
      </div>
      <ScriptAntesDaPintura codigo={SCRIPT_LUGAR} />
    </>
  );
}

/**
 * Faixa no topo enquanto o app mostra os dados de exemplo. "Começar com meus dados" sai direto quando nada é
 * da pessoa; se ela lançou ou mudou algo no exemplo, a faixa pergunta antes se leva isso ou começa do zero (#3).
 */
export function AvisoDemo() {
  const hidratado = useHidratado();
  const demo = useGrana((s) => s.demo);
  const resumo = useGrana((s) => {
    const d = dadosDaPessoa(s);
    return temAlgoDaPessoa(d) ? resumoDaPessoa(d) : '';
  });
  const sairDoExemplo = useGrana((s) => s.sairDoExemplo);
  const router = useRouter();
  const [perguntando, setPerguntando] = useState(false);
  // Se o que era da pessoa sai com a pergunta aberta (ela desfez o lançamento), a pergunta fecha de vez:
  // não pode reabrir sozinha no próximo lançamento.
  if (perguntando && resumo === '') setPerguntando(false);
  const foco = useRef<'pergunta' | 'comecar' | null>(null);
  const pergunta = useRef<HTMLParagraphElement>(null);
  const comecar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (foco.current === 'pergunta') pergunta.current?.focus();
    if (foco.current === 'comecar') comecar.current?.focus();
    foco.current = null;
  }, [perguntando]);

  if (!hidratado) return <LugarDaFaixa />;
  if (!demo) return null;

  const aberto = perguntando && resumo !== '';
  // Botões, não links: Ctrl+clique abriria outra aba e apagaria os dados nesta. A faixa some com o foco nela,
  // então o foco vai para o conteúdo, que é o que vem depois dela.
  const sair = (levar: boolean) => {
    sairDoExemplo(levar);
    router.push('/');
    document.getElementById('conteudo')?.focus();
  };
  const responder = (abrir: boolean) => {
    foco.current = abrir ? 'pergunta' : 'comecar';
    setPerguntando(abrir);
  };

  return (
    <aside aria-label="Modo demonstração" className="bg-secundario-fundo text-secundario-texto">
      {/* Alinha com o cabeçalho, logo abaixo. As duas linhas têm 44px, então o respiro é igual em cima e embaixo, mesmo quando o botão quebra. */}
      <div className={`${larguraInicio} py-1 text-sm`}>
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <p className="flex min-h-11 items-center gap-2 font-semibold">
            <FlaskConical size={16} aria-hidden="true" />
            Você está vendo dados de exemplo
          </p>
          {!aberto &&
            <button ref={comecar} type="button" onClick={() => (resumo ? responder(true) : sair(false))} className={acao}>
              Começar com meus dados
            </button>}
        </div>
        {aberto && (
          <div className="flex flex-col gap-3 pt-1 pb-3">
            <div className="flex flex-col gap-1">
              <p ref={pergunta} tabIndex={-1} className="font-semibold outline-none">
                O que é seu neste exemplo: {resumo}.
              </p>
              <p>Leve isso para os seus dados ou comece do zero. O que é do exemplo sai nos dois casos.</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <button type="button" onClick={() => sair(true)} className={`${pilula} bg-acao text-acao-texto hover:bg-acao-hover`}>
                Levar o que é meu
              </button>
              <button type="button" onClick={() => sair(false)} className={`${pilula} border border-current hover:bg-superficie/60`}>
                Começar do zero
              </button>
              <button type="button" onClick={() => responder(false)} className={`${acao} px-1`}>
                Continuar no exemplo
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

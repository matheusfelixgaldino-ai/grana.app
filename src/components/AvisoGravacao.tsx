'use client';

import { useRef, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { larguraInicio } from '@/components/estilos';
import { useAvisoPreso } from '@/lib/alturaDoAviso';
import { baixarCopia } from '@/lib/dados/baixarCopia';
import { estadoGravacao } from '@/lib/dados/gravacao';
import { ficarComEstaAba, ficarComOutraAba, tentarGravar, useGrana } from '@/lib/dados/store';
import { useGravacao } from '@/lib/dados/useGravacao';

const acao = 'inline-flex min-h-11 items-center text-left font-semibold underline underline-offset-4';

const TEXTOS = {
  falhou: 'Não deu para salvar neste aparelho. Se você fechar o app agora, perde as últimas mudanças.',
  denovo: 'Ainda não deu para salvar. Libere espaço no aparelho e tente de novo, sem fechar o app.',
  conflito: 'Outra aba salvou mudanças, e as desta aba ainda não foram salvas. Escolha com quais ficar: as outras se perdem.',
};

/**
 * Faixa no topo das três telas enquanto o que a pessoa fez não está salvo no aparelho (DESIGN.md › Aviso de falha ao
 * salvar). Só sai quando uma gravação dá certo ou, se outra aba também mudou os dados, quando a pessoa escolhe com
 * quais ficar. A região `alert` fica sempre na página, para o texto ser anunciado.
 */
export function AvisoGravacao() {
  const estado = useGravacao();
  const falhou = estado !== 'ok';
  const demo = useGrana((s) => s.demo);
  const faixa = useRef<HTMLElement>(null);
  const preso = useAvisoPreso(faixa, falhou);
  /** Tentativas que falharam: o texto muda e é anunciado de novo a cada uma. */
  const [tentativas, setTentativas] = useState(0);
  if (!falhou && tentativas > 0) setTentativas(0);

  function agir(tentar: () => void) {
    tentar();
    if (estadoGravacao() !== 'ok') return setTentativas((n) => n + 1);
    // A faixa some com o foco nela: ele vai para o conteúdo, que vem logo depois.
    document.getElementById('conteudo')?.focus({ preventScroll: true });
  }
  const botao = (rotulo: string, tentar: () => void) => (
    <button type="button" onClick={() => agir(tentar)} className={acao}>
      {rotulo}
    </button>
  );

  return (
    <aside
      ref={faixa}
      aria-label="Mudanças não salvas"
      data-parte="aviso-gravacao"
      className={falhou ? `${preso ? 'sticky top-0 z-10' : ''} bg-apertado-tint text-apertado-ink` : 'sr-only'}
    >
      <div className={falhou ? `${larguraInicio} flex flex-wrap items-center justify-between gap-x-6 pt-2 pb-1 text-sm lg:py-1` : ''}>
        <div role="alert" className="min-w-0 max-w-[90ch] flex-[1_1_16rem]">
          {falhou && (
            <p key={`${estado}-${tentativas}`} className="flex items-start gap-2 font-semibold">
              <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
              {TEXTOS[estado === 'conflito' ? 'conflito' : tentativas > 0 ? 'denovo' : 'falhou']}
            </p>
          )}
        </div>
        {falhou && (
          <div className="flex flex-wrap items-center gap-x-6">
            {estado === 'falhou' && botao('Tentar de novo', tentarGravar)}
            {estado === 'conflito' && botao('Ficar com as desta aba', ficarComEstaAba)}
            {estado === 'conflito' && botao('Ficar com as da outra aba', ficarComOutraAba)}
            {/* O exemplo não entra em cópia (SecaoCopia.tsx). */}
            {!demo && (
              <button type="button" onClick={baixarCopia} className={acao}>
                Baixar cópia
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}

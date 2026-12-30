'use client';

import { useEffect, useId, useRef, useState, type Ref } from 'react';
import { CircleAlert, Download } from 'lucide-react';
import { CartaoSecao } from '@/components/CartaoSecao';
import { useFecharDesfazer } from '@/components/Desfazer';
import { botaoFantasma, botaoSecundario } from '@/components/estilos';
import { RestaurarCopia } from '@/components/RestaurarCopia';
import { baixarCopia, type CopiaBaixada } from '@/lib/dados/baixarCopia';
import { diaDaCopia, resumoDosDados } from '@/lib/dados/copia';
import { dadosDaPessoa, resumoDaPessoa } from '@/lib/dados/exemplo';
import { mesmosDados, useGrana, type Restauracao } from '@/lib/dados/store';
import { useGravacao } from '@/lib/dados/useGravacao';

type Feito = ({ tipo: 'baixada' } & CopiaBaixada) | { tipo: 'restaurada'; dia: string; restauracao: Restauracao; gravada: boolean } | { tipo: 'desfeita' };

/** Ajustes › Cópia de segurança: um arquivo com tudo, para trocar de aparelho ou recuperar os dados. */
export function SecaoCopia() {
  const estado = useGrana();
  const { demo, restaurarCopia, desfazerRestauracao } = estado;
  const fecharDesfazer = useFecharDesfazer();
  const salvou = useGravacao() === 'ok';
  const [feito, setFeito] = useState<Feito | null>(null);
  const idMotivo = useId();
  const podeDesfazer = feito?.tipo === 'restaurada' && mesmosDados(estado, feito.restauracao.depois);
  // Restaurada com a gravação falhando: só vale dizer "restaurada" depois que ela for salva. Se a pessoa ficou com os
  // dados de outra aba, a cópia foi descartada.
  if (feito?.tipo === 'restaurada' && salvou && !feito.gravada) setFeito(podeDesfazer ? { ...feito, gravada: true } : null);
  // Os dados mudaram depois do aviso: o problema apontado pode já ter sido corrigido.
  if (feito?.tipo === 'baixada' && feito.problema && !mesmosDados(estado, feito.base)) setFeito(null);
  // "Desfazer" some com o foco nele: vai para a frase que diz o resultado.
  const resultado = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (feito?.tipo === 'desfeita') resultado.current?.focus();
  }, [feito]);

  const doExemplo = demo ? resumoDaPessoa(dadosDaPessoa(estado)) : '';
  const aqui = demo ? ['Dados de exemplo', ...(doExemplo ? [`O que é seu nele: ${doExemplo}`] : [])] : resumoDosDados(estado);

  const baixar = () => setFeito({ tipo: 'baixada', ...baixarCopia() });

  return (
    <CartaoSecao
      id="secao-copia"
      titulo="Cópia de segurança"
      apoio="Um arquivo com tudo: saldo, contas, metas, lançamentos, categorias e orçamentos. Use para trocar de aparelho ou recuperar seus dados."
    >
      <div className="flex flex-col gap-4">
        <p className="-mt-2 text-sm text-texto-suave">O arquivo mostra seus gastos: guarde num lugar seguro.</p>
        <RestaurarCopia
          aqui={aqui}
          onEscolher={() => setFeito(null)}
          onRestaurar={({ criadaEm, dados }) => {
            // Um "Desfazer" de antes traria um item antigo para os dados restaurados.
            fecharDesfazer();
            setFeito({ tipo: 'restaurada', dia: diaDaCopia(criadaEm), restauracao: restaurarCopia(dados), gravada: false });
          }}
          baixarAtual={
            demo ? null : (
              <button type="button" onClick={baixar} className={`${botaoSecundario} gap-2`}>
                <Download size={20} aria-hidden="true" />
                Baixar cópia do que está aqui
              </button>
            )
          }
        >
          <button
            type="button"
            aria-disabled={demo || undefined}
            aria-describedby={demo ? idMotivo : undefined}
            onClick={() => !demo && baixar()}
            className={`${botaoSecundario} gap-2 ${demo ? 'cursor-not-allowed opacity-45' : ''}`}
          >
            <Download size={20} aria-hidden="true" />
            Baixar cópia
          </button>
        </RestaurarCopia>
        {demo && (
          <p id={idMotivo} className="text-sm text-texto-suave">
            Dados de exemplo não entram na cópia. Comece com os seus para poder baixar.
          </p>
        )}
        <div className={`flex flex-col items-start ${feito ? '' : '-mt-4'}`}>
          <Resultado
            feito={feito}
            salvou={salvou}
            podeDesfazer={podeDesfazer}
            refTexto={resultado}
            onDesfazer={(r) => {
              // Conferido de novo no store: outra aba pode ter gravado um instante antes.
              if (desfazerRestauracao(r)) setFeito({ tipo: 'desfeita' });
            }}
          />
        </div>
      </div>
    </CartaoSecao>
  );
}

function Resultado({ feito, salvou, podeDesfazer, refTexto, onDesfazer }: { feito: Feito | null; salvou: boolean; podeDesfazer: boolean; refTexto: Ref<HTMLParagraphElement>; onDesfazer(r: Restauracao): void }) {
  const problema = feito?.tipo === 'baixada' && feito.problema;
  const certo = feito?.tipo === 'baixada' ? !problema : salvou;
  let texto = '';
  if (feito?.tipo === 'baixada') texto = problema || `Cópia pronta. Procure ${feito.nome} nos seus downloads.`;
  if (feito?.tipo === 'desfeita') texto = 'Restauração desfeita. Está tudo como antes.';
  if (feito?.tipo === 'restaurada') {
    texto = salvou ? `Cópia de ${feito.dia} restaurada.` : `A cópia de ${feito.dia} está na tela, mas ainda não foi salva neste aparelho.`;
  }
  return (
    <>
      <p ref={refTexto} tabIndex={-1} role="status" className={`font-semibold outline-none [overflow-wrap:anywhere] ${problema ? 'flex items-start gap-2' : ''} ${certo ? 'text-folgado-ink' : 'text-apertado-ink'}`}>
        {problema ? (
          <>
            <CircleAlert size={18} aria-hidden="true" className="mt-[3px] shrink-0" />
            <span className="min-w-0">{texto}</span>
          </>
        ) : (
          texto
        )}
      </p>
      {feito?.tipo === 'restaurada' &&
        (podeDesfazer ? (
          <button type="button" onClick={() => onDesfazer(feito.restauracao)} className={`${botaoFantasma} -ml-2`}>
            Desfazer
          </button>
        ) : (
          <p className="text-sm text-texto-suave">Os dados mudaram depois disso, então não dá mais para desfazer.</p>
        ))}
    </>
  );
}

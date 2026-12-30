'use client';

import { useId, useState } from 'react';
import { Download } from 'lucide-react';
import { CartaoSecao } from '@/components/CartaoSecao';
import { useFecharDesfazer } from '@/components/Desfazer';
import { botaoFantasma, botaoSecundario } from '@/components/estilos';
import { RestaurarCopia } from '@/components/RestaurarCopia';
import { baixarCopia } from '@/lib/dados/baixarCopia';
import { diaDaCopia, resumoDosDados } from '@/lib/dados/copia';
import { dadosDaPessoa, resumoDaPessoa } from '@/lib/dados/exemplo';
import { mesmosDados, useGrana, type Restauracao } from '@/lib/dados/store';
import { useGravacao } from '@/lib/dados/useGravacao';

type Feito = { tipo: 'baixada'; nome: string } | { tipo: 'restaurada'; dia: string; restauracao: Restauracao } | { tipo: 'desfeita' };

/** Ajustes › Cópia de segurança: um arquivo com tudo, para trocar de aparelho ou recuperar os dados. */
export function SecaoCopia() {
  const estado = useGrana();
  const { demo, restaurarCopia, desfazerRestauracao } = estado;
  const fecharDesfazer = useFecharDesfazer();
  const salvou = useGravacao() === 'ok';
  const [feito, setFeito] = useState<Feito | null>(null);
  const idMotivo = useId();

  const doExemplo = demo ? resumoDaPessoa(dadosDaPessoa(estado)) : '';
  const aqui = demo ? ['Dados de exemplo', ...(doExemplo ? [`O que é seu nele: ${doExemplo}`] : [])] : resumoDosDados(estado);

  const baixar = () => setFeito({ tipo: 'baixada', nome: baixarCopia() });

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
            setFeito({ tipo: 'restaurada', dia: diaDaCopia(criadaEm), restauracao: restaurarCopia(dados) });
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
            Você está vendo dados de exemplo: não há o que copiar.
          </p>
        )}
        <div className={`flex flex-col items-start ${feito ? '' : '-mt-4'}`}>
          <Resultado
            feito={feito}
            salvou={salvou}
            podeDesfazer={feito?.tipo === 'restaurada' && mesmosDados(estado, feito.restauracao.depois)}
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

function Resultado({ feito, salvou, podeDesfazer, onDesfazer }: { feito: Feito | null; salvou: boolean; podeDesfazer: boolean; onDesfazer(r: Restauracao): void }) {
  let texto = '';
  if (feito?.tipo === 'baixada') texto = `Cópia pronta. Procure ${feito.nome} nos seus downloads.`;
  if (feito?.tipo === 'desfeita') texto = 'Restauração desfeita. Está tudo como antes.';
  if (feito?.tipo === 'restaurada') {
    texto = salvou ? `Cópia de ${feito.dia} restaurada.` : `A cópia de ${feito.dia} está na tela, mas ainda não foi salva neste aparelho.`;
  }
  return (
    <>
      <p role="status" className={`font-semibold [overflow-wrap:anywhere] ${salvou ? 'text-folgado-ink' : 'text-apertado-ink'}`}>
        {texto}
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

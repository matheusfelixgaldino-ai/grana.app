import Link from 'next/link';
import { botaoFantasma, cartao, tituloSecao } from '@/components/estilos';
import { formatarDataCurta } from '@/lib/datas';
import { maisRecentes } from '@/lib/dados/ordenar';
import { formatarBRL } from '@/lib/dinheiro';
import type { Lancamento } from '@/lib/folego/tipos';

/**
 * Coluna de apoio do Início em tela larga (≥ 1024px): os lançamentos mais recentes, só para consulta.
 * Abaixo de 1024px fica escondida; no celular o histórico mora em Lançamentos.
 */
export function UltimosLancamentos({ lancamentos, limite = 5 }: { lancamentos: Lancamento[]; limite?: number }) {
  const recentes = maisRecentes(lancamentos).slice(0, limite);
  return (
    <section aria-labelledby="ultimos-lancamentos" className="hidden flex-col gap-3 lg:flex">
      <h2 id="ultimos-lancamentos" className={tituloSecao}>
        Últimos lançamentos
      </h2>
      {recentes.length === 0 ? (
        <div className="flex flex-col items-start gap-1">
          <p className="max-w-[60ch] text-texto-suave">
            Nenhum lançamento ainda. Quando você registrar um gasto ou uma entrada, ele aparece aqui.
          </p>
          <Link href="/lancamentos" className={`${botaoFantasma} -ml-2`}>
            Registrar o primeiro gasto
          </Link>
        </div>
      ) : (
        <>
          <ul className={`${cartao} flex flex-col divide-y divide-linha py-2`}>
            {recentes.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 flex-col">
                  <span className="font-semibold [overflow-wrap:anywhere]">{l.descricao}</span>
                  <span className="text-[0.8125rem] text-texto-suave">{formatarDataCurta(l.data)}</span>
                </div>
                <span className={`valor shrink-0 font-semibold ${l.tipo === 'entrada' ? 'text-folgado-ink' : ''}`}>
                  {l.tipo === 'gasto' ? '−' : '+'}
                  {formatarBRL(l.valor)}
                </span>
              </li>
            ))}
          </ul>
          <Link href="/lancamentos" className={`${botaoFantasma} -ml-2 self-start`}>
            Ver todos os lançamentos
          </Link>
        </>
      )}
    </section>
  );
}

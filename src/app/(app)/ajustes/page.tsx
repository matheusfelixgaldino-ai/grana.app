'use client';

import { useState, type CSSProperties, type FormEvent } from 'react';
import { CartaoSecao } from '@/components/CartaoSecao';
import { SecaoContas } from '@/components/SecaoContas';
import { SecaoCopia } from '@/components/SecaoCopia';
import { SecaoCSV } from '@/components/SecaoCSV';
import { SecaoCategorias } from '@/components/SecaoCategorias';
import { SecaoMetas } from '@/components/SecaoMetas';
import { SecaoTema } from '@/components/SecaoTema';
import { CaixaNegativo } from '@/components/CaixaNegativo';
import { CampoValor, ERRO_VALOR } from '@/components/CampoValor';
import { larguraEmEm } from '@/components/CampoValorDestaque';
import { botaoSecundario, larguraInicio, paddingInferiorMain, tituloPagina } from '@/components/estilos';
import { useGrana } from '@/lib/dados/store';
import { useHoje } from '@/lib/dados/useHoje';
import { useHidratado } from '@/lib/dados/useHidratado';
import { formatarBRL, parseSaldoBRL } from '@/lib/dinheiro';
import { saldoAtual } from '@/lib/folego/saldo';

export default function Ajustes() {
  const hidratado = useHidratado();
  if (!hidratado) {
    return (
      <main aria-busy="true" className={`${larguraInicio} ${paddingInferiorMain}`}>
        <p className="sr-only">Carregando…</p>
      </main>
    );
  }
  return (
    <main className={`${larguraInicio} pt-2 lg:pt-7 ${paddingInferiorMain}`}>
      <h1 className={tituloPagina}>Ajustes</h1>
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start">
        <div className="flex min-w-0 flex-col gap-4">
          <SecaoSaldo />
          <SecaoContas />
          <SecaoMetas />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <SecaoCategorias />
          <SecaoCopia />
          <SecaoCSV />
          <SecaoTema />
        </div>
      </div>
    </main>
  );
}

function SecaoSaldo() {
  const { ajuste, lancamentos, definirSaldo, demo } = useGrana();
  const hoje = useHoje();
  const [texto, setTexto] = useState('');
  const [noNegativo, setNoNegativo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [saiuDoExemplo, setSaiuDoExemplo] = useState(false);

  function enviar(e: FormEvent) {
    e.preventDefault();
    const centavos = parseSaldoBRL(texto, noNegativo);
    if (centavos === null) return setErro(ERRO_VALOR);
    setSaiuDoExemplo(demo);
    definirSaldo(centavos);
    setTexto('');
    setNoNegativo(false);
  }

  return (
    <CartaoSecao id="secao-saldo" titulo="Saldo">
      <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
        {ajuste && (
          <SaldoEmDestaque rotulo={demo ? 'Saldo do exemplo' : 'Saldo atual'} centavos={saldoAtual(ajuste, lancamentos, hoje)} />
        )}
        <div className="flex flex-col gap-1">
          <CampoValor id="novo-saldo" label="Novo saldo" saldo valor={texto} erro={erro} onChange={(t) => { setTexto(t); setErro(null); }} />
          <CaixaNegativo id="novo-saldo-negativo" marcada={noNegativo} onChange={setNoNegativo} />
        </div>
        {/* Informar o saldo no exemplo é começar de verdade: a faixa de exemplo não fica sobre dados reais (#3). */}
        {demo && (
          <p id="saldo-sai-do-exemplo" className="text-sm text-texto-suave">
            Informar o seu saldo encerra o exemplo. O que você criou nele fica, e as mudanças nas categorias também; o resto sai.
          </p>
        )}
        <button type="submit" aria-describedby={demo ? 'saldo-sai-do-exemplo' : undefined} className={botaoSecundario}>
          Atualizar saldo
        </button>
        {/* A faixa de exemplo some sem aviso: a região fica sempre na página para o leitor de tela anunciar a saída. */}
        <p role="status" className="text-sm text-texto-suave empty:hidden">
          {saiuDoExemplo ? 'Você saiu do exemplo. O que era seu continua aqui.' : ''}
        </p>
      </form>
    </CartaoSecao>
  );
}

/** O número da seção (DESIGN.md › Hierarchy). O saldo negativo leva o sinal, sem cor de alerta. */
function SaldoEmDestaque({ rotulo, centavos }: { rotulo: string; centavos: number }) {
  const valor = formatarBRL(Math.abs(centavos));
  return (
    <div className="flex flex-col gap-1">
      <p className="text-texto-suave">{rotulo}</p>
      <div className="@container">
        <p className="saldo-destaque font-display font-bold whitespace-nowrap" style={{ '--larg': larguraEmEm(`−${valor}`) } as CSSProperties}>
          {centavos < 0 && (
            <>
              <span className="sr-only">negativo de </span>
              <span aria-hidden="true">−</span>
            </>
          )}
          {valor}
        </p>
      </div>
    </div>
  );
}

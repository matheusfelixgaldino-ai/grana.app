'use client';

import { useState, type FormEvent } from 'react';
import { Campo } from '@/components/Campo';
import { useDesfazer } from '@/components/Desfazer';
import { CampoValor, ERRO_VALOR } from '@/components/CampoValor';
import { botaoPrimario, botaoSecundario, cartao, tituloSecao, tituloTela } from '@/components/estilos';
import { useGrana } from '@/lib/dados/store';
import { useHidratado } from '@/lib/dados/useHidratado';
import { formatarBRL, parseValorBRL } from '@/lib/dinheiro';
import { saldoAtual } from '@/lib/folego/calculo';

export default function Ajustes() {
  const hidratado = useHidratado();
  if (!hidratado) {
    return (
      <main aria-busy="true" className="mx-auto w-full max-w-[480px] px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8">
        <p className="sr-only">Carregando…</p>
      </main>
    );
  }
  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-col gap-10 px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8">
      <h1 className={tituloTela}>Ajustes</h1>
      <SecaoSaldo />
      <SecaoContas />
      <section aria-labelledby="secao-csv" className="flex flex-col gap-3">
        <h2 id="secao-csv" className={tituloSecao}>
          Seus dados (CSV)
        </h2>
        <p className="text-texto-suave">Importar e exportar seus lançamentos em CSV chega na próxima etapa.</p>
      </section>
    </main>
  );
}

function SecaoSaldo() {
  const { ajuste, lancamentos, definirSaldo } = useGrana();
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState<string | null>(null);

  function enviar(e: FormEvent) {
    e.preventDefault();
    const centavos = parseValorBRL(texto);
    if (centavos === null) return setErro(ERRO_VALOR);
    definirSaldo(centavos);
    setTexto('');
  }

  return (
    <section aria-labelledby="secao-saldo" className="flex flex-col gap-3">
      <h2 id="secao-saldo" className={tituloSecao}>
        Saldo
      </h2>
      <form onSubmit={enviar} noValidate className={`${cartao} flex flex-col gap-5`}>
        {ajuste && (
          <p className="flex items-baseline justify-between">
            <span className="text-texto-suave">Saldo atual</span>
            <span className="valor text-[1.25rem] font-semibold">{formatarBRL(saldoAtual(ajuste, lancamentos))}</span>
          </p>
        )}
        <CampoValor id="novo-saldo" label="Novo saldo" valor={texto} erro={erro} onChange={(t) => { setTexto(t); setErro(null); }} />
        <button type="submit" className={botaoSecundario}>
          Atualizar saldo
        </button>
      </form>
    </section>
  );
}

function SecaoContas() {
  const { contas, adicionarConta, removerConta, restaurarConta } = useGrana();
  const oferecerDesfazer = useDesfazer();
  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState('');
  const [dia, setDia] = useState('');
  const [erros, setErros] = useState<{ descricao?: string; valor?: string; dia?: string }>({});

  function enviar(e: FormEvent) {
    e.preventDefault();
    const centavos = parseValorBRL(valor);
    const diaN = Number(dia);
    const novos = {
      descricao: descricao.trim() ? undefined : 'Dê um nome para a conta',
      valor: centavos === null ? ERRO_VALOR : undefined,
      dia: /^\d{1,2}$/.test(dia) && diaN >= 1 && diaN <= 31 ? undefined : 'Escolha um dia entre 1 e 31',
    };
    setErros(novos);
    if (novos.descricao || novos.valor || novos.dia) return;
    adicionarConta({ descricao: descricao.trim(), valor: centavos!, diaVencimento: diaN });
    setDescricao('');
    setValor('');
    setDia('');
  }

  return (
    <section aria-labelledby="secao-contas" className="flex flex-col gap-3">
      <h2 id="secao-contas" className={tituloSecao}>
        Contas fixas
      </h2>
      <p className="text-texto-suave">Aluguel, internet, celular: o que sai todo mês. Elas são descontadas antes do R$ por dia.</p>
      {contas.length > 0 && (
        <ul className={`${cartao} flex flex-col divide-y divide-linha py-2`}>
          {contas.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 py-3">
              <div className="flex flex-col">
                <span className="font-semibold">{c.descricao}</span>
                <span className="text-[0.8125rem] text-texto-suave">dia {c.diaVencimento}</span>
              </div>
              <div className="flex flex-col items-end">
                <span className="valor font-semibold">{formatarBRL(c.valor)}</span>
                <button
                  type="button"
                  aria-label={`Remover ${c.descricao}`}
                  onClick={() => {
                    removerConta(c.id);
                    oferecerDesfazer(`"${c.descricao}" removida`, () => restaurarConta(c));
                  }}
                  className="min-h-12 px-2 -mr-2 text-[0.8125rem] font-semibold text-texto-suave hover:text-texto"
                >
                  Remover
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={enviar} noValidate className={`${cartao} flex flex-col gap-5`}>
        <Campo id="conta-descricao" label="Descrição" value={descricao} erro={erros.descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Aluguel, internet, academia…" />
        <CampoValor id="conta-valor" label="Valor" valor={valor} erro={erros.valor} onChange={(t) => setValor(t)} />
        <Campo
          id="conta-dia"
          label="Dia do vencimento"
          inputMode="numeric"
          placeholder="Ex.: 10"
          value={dia}
          erro={erros.dia}
          onChange={(e) => setDia(e.target.value)}
        />
        <button type="submit" className={botaoPrimario}>
          Adicionar conta
        </button>
      </form>
    </section>
  );
}

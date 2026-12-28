'use client';

import { useState, type FormEvent } from 'react';
import { Campo } from '@/components/Campo';
import { SecaoCSV } from '@/components/SecaoCSV';
import { SecaoCategorias } from '@/components/SecaoCategorias';
import { SecaoMetas } from '@/components/SecaoMetas';
import { SecaoTema } from '@/components/SecaoTema';
import { useDesfazer } from '@/components/Desfazer';
import { CampoValor, ERRO_VALOR } from '@/components/CampoValor';
import { botaoPrimario, botaoSecundario, cartao, colunaTela, gradeTela, tituloSecao, tituloTela, paddingInferiorMain } from '@/components/estilos';
import { encurtar } from '@/lib/texto';
import { useGrana } from '@/lib/dados/store';
import { useHidratado } from '@/lib/dados/useHidratado';
import { mesDe } from '@/lib/datas';
import { useHoje } from '@/lib/dados/useHoje';
import { formatarBRL, parseValorBRL } from '@/lib/dinheiro';
import { saldoAtual } from '@/lib/folego/calculo';

export default function Ajustes() {
  const hidratado = useHidratado();
  if (!hidratado) {
    return (
      <main aria-busy="true" className={`${colunaTela} ${paddingInferiorMain}`}>
        <p className="sr-only">Carregando…</p>
      </main>
    );
  }
  return (
    <main className={`${gradeTela} ${paddingInferiorMain}`}>
      <div className="flex flex-col gap-10">
        <h1 className={tituloTela}>Ajustes</h1>
        <SecaoSaldo />
        <SecaoContas />
        <SecaoMetas />
      </div>
      <div className="mt-10 flex flex-col gap-10 lg:mt-0">
        <SecaoCategorias />
        <SecaoCSV />
        <SecaoTema />
      </div>
    </main>
  );
}

function SecaoSaldo() {
  const { ajuste, lancamentos, definirSaldo, demo } = useGrana();
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [saiuDoExemplo, setSaiuDoExemplo] = useState(false);

  function enviar(e: FormEvent) {
    e.preventDefault();
    const centavos = parseValorBRL(texto);
    if (centavos === null) return setErro(ERRO_VALOR);
    setSaiuDoExemplo(demo);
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
          <p className="flex flex-wrap items-baseline justify-between gap-x-4">
            <span className="text-texto-suave">{demo ? 'Saldo do exemplo' : 'Saldo atual'}</span>
            <span className="valor text-[1.25rem] font-semibold">{formatarBRL(saldoAtual(ajuste, lancamentos))}</span>
          </p>
        )}
        <CampoValor id="novo-saldo" label="Novo saldo" valor={texto} erro={erro} onChange={(t) => { setTexto(t); setErro(null); }} />
        {/* Informar o saldo no exemplo é começar de verdade: a faixa de exemplo não fica sobre dados reais (#3). */}
        {demo && (
          <p id="saldo-sai-do-exemplo" className="text-sm text-texto-suave">
            Informar o seu saldo encerra o exemplo. O que você lançou ou mudou nele fica; o resto sai.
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
    </section>
  );
}

function SecaoContas() {
  const { contas, adicionarConta, removerConta, restaurarConta } = useGrana();
  const oferecerDesfazer = useDesfazer();
  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState('');
  const [dia, setDia] = useState('');
  const [jaPaga, setJaPaga] = useState(false);
  const [erros, setErros] = useState<{ descricao?: string; valor?: string; dia?: string }>({});

  const hoje = useHoje();
  const diaN = Number(dia);
  const diaValido = /^\d{1,2}$/.test(dia) && diaN >= 1 && diaN <= 31;
  // Venceu (ou vence hoje) neste mês: pode já ter saído do saldo informado.
  const podeTerPago = diaValido && diaN <= Number(hoje.slice(8, 10));

  function enviar(e: FormEvent) {
    e.preventDefault();
    const centavos = parseValorBRL(valor);
    const novos = {
      descricao: descricao.trim() ? undefined : 'Dê um nome para a conta',
      valor: centavos === null ? ERRO_VALOR : undefined,
      dia: diaValido ? undefined : 'Escolha um dia entre 1 e 31',
    };
    setErros(novos);
    if (novos.descricao || novos.valor || novos.dia) return;
    const pagaEm = podeTerPago && jaPaga ? `${mesDe(hoje)}-${String(diaN).padStart(2, '0')}` : undefined;
    adicionarConta({ descricao: descricao.trim(), valor: centavos!, diaVencimento: diaN }, { pagaEm });
    setDescricao('');
    setValor('');
    setDia('');
    setJaPaga(false);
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
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-3 py-3">
              <div className="flex min-w-0 flex-col">
                <span className="font-semibold [overflow-wrap:anywhere]">{c.descricao}</span>
                <span className="text-[0.8125rem] text-texto-suave">dia {c.diaVencimento}</span>
              </div>
              <div className="ml-auto flex flex-col items-end">
                <span className="valor font-semibold">{formatarBRL(c.valor)}</span>
                <button
                  type="button"
                  aria-label={`Remover ${c.descricao}`}
                  onClick={() => {
                    removerConta(c.id);
                    oferecerDesfazer(`"${encurtar(c.descricao)}" removida`, () => restaurarConta(c), 'remocao');
                  }}
                  className="-mr-2 min-h-12 rounded-[10px] px-2 text-[0.8125rem] font-semibold text-texto-suave hover:text-texto"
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
        {podeTerPago && (
          <div className="flex min-h-12 items-start gap-3">
            <input
              id="conta-ja-paga"
              type="checkbox"
              checked={jaPaga}
              onChange={(e) => setJaPaga(e.target.checked)}
              aria-describedby="conta-ja-paga-dica"
              className="mt-1 size-5 shrink-0 accent-[var(--acao)]"
            />
            <div className="flex flex-col">
              <label htmlFor="conta-ja-paga" className="font-semibold">
                Já paguei este mês
              </label>
              <p id="conta-ja-paga-dica" className="text-[0.8125rem] text-texto-suave">
                Marque se ela já saiu do saldo que você informou.
              </p>
            </div>
          </div>
        )}
        <button type="submit" className={botaoPrimario}>
          Adicionar conta
        </button>
      </form>
    </section>
  );
}

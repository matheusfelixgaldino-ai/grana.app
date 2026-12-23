'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Sprout, TriangleAlert } from 'lucide-react';
import { CampoValor, ERRO_VALOR } from '@/components/CampoValor';
import { useDesfazer } from '@/components/Desfazer';
import { NumeroDoDia } from '@/components/NumeroDoDia';
import { OndeMaisGastei } from '@/components/OndeMaisGastei';
import { ondeMaisGastei } from '@/lib/categorias/resumo';
import { ReguaFolego } from '@/components/ReguaFolego';
import { SeloEstado } from '@/components/SeloEstado';
import { UltimosLancamentos } from '@/components/UltimosLancamentos';
import { botaoFantasma, botaoPrimario, cartao, colunaTela, gradeTela, paddingInferiorMain, tituloSecao, tituloTela } from '@/components/estilos';
import { useGrana } from '@/lib/dados/store';
import { temDadosProprios } from '@/lib/landing/exemplo';
import { useHidratado } from '@/lib/dados/useHidratado';
import { ultimoDiaDoMes } from '@/lib/datas';
import { useHoje } from '@/lib/dados/useHoje';
import { formatarBRL, parseValorBRL } from '@/lib/dinheiro';
import { calcularFolego, contasPendentes, metasLevamOResto } from '@/lib/folego/calculo';
import { descricaoGuardar, metasPendentes, puladaNoMes } from '@/lib/metas/calculo';
import type { Meta, ResumoFolego } from '@/lib/folego/tipos';

const dias = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`;

function fraseContexto(r: ResumoFolego): string {
  if (metasLevamOResto(r)) return 'Suas metas levam o que sobra do mês. Se precisar desse dinheiro, dá para pular uma este mês.';
  if (r.disponivel <= 0) return 'As contas do mês já passam do seu saldo.';
  if (r.diasFaltando > 0) return `No ritmo atual, o dinheiro acaba ${dias(r.diasFaltando)} antes do fim do mês.`;
  if (r.diasSobra > 0) return `No ritmo atual, ${r.diasSobra === 1 ? 'sobra' : 'sobram'} ${dias(r.diasSobra)} no fim do mês.`;
  return 'No ritmo atual, o dinheiro chega certinho ao fim do mês.';
}

/** Aviso antes de guardar uma contribuição maior do que sobra depois das contas (sobra pode ser zero ou negativa). */
function textoAvisoGuardar(valor: number, sobra: number): string {
  const guardar = `Guardar ${formatarBRL(valor)} agora`;
  if (sobra > 0) {
    return `Depois das contas, ${sobra === 100 ? 'sobra' : 'sobram'} ${formatarBRL(sobra)}. ${guardar} deixa faltando ${formatarBRL(valor - sobra)} para fechar o mês.`;
  }
  if (sobra === 0) return `Depois das contas, não sobra nada. ${guardar} deixa faltando ${formatarBRL(valor)} para fechar o mês.`;
  return `As contas já passam do seu saldo em ${formatarBRL(-sobra)}. ${guardar} aumenta o que falta para ${formatarBRL(valor - sobra)}.`;
}

/** "Ainda vence este mês" sem nada pendente. Meta pulada não foi guardada: a frase não diz que foi. */
function fraseTudoEmDia(temContas: boolean, temMetas: boolean, algumaPulada: boolean): string {
  if (!temMetas) return 'Tudo pago este mês. Nenhuma conta fixa vence até o fim do mês.';
  if (!temContas) return algumaPulada ? 'Nada mais para guardar este mês.' : 'Tudo guardado este mês.';
  return algumaPulada ? 'Tudo pago, e nada mais para guardar este mês.' : 'Tudo pago e guardado este mês.';
}

export default function Inicio() {
  const hidratado = useHidratado();
  const ajuste = useGrana((s) => s.ajuste);

  if (!hidratado) {
    return (
      <main aria-busy="true" className={`${colunaTela} ${paddingInferiorMain}`}>
        <p className="sr-only">Carregando…</p>
      </main>
    );
  }
  return ajuste === null ? <PrimeiroSaldo /> : <Folego />;
}

function PrimeiroSaldo() {
  const definirSaldo = useGrana((s) => s.definirSaldo);
  const carregarDemo = useGrana((s) => s.carregarDemo);
  const temDados = useGrana(temDadosProprios);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState<string | null>(null);

  function enviar(e: FormEvent) {
    e.preventDefault();
    const centavos = parseValorBRL(texto);
    if (centavos === null) return setErro(ERRO_VALOR);
    definirSaldo(centavos);
  }

  return (
    <main className={`${colunaTela} gap-8 pt-10 ${paddingInferiorMain}`}>
      <div className="flex flex-col gap-3">
        <h1 className={tituloTela}>Quanto você tem hoje?</h1>
        <p className="text-texto-suave">
          Some o que está na conta e na carteira. A gente divide pelo resto do mês e te diz quanto dá para gastar por dia.
        </p>
      </div>
      <form onSubmit={enviar} noValidate className="flex flex-col gap-6">
        <CampoValor id="saldo-inicial" label="Saldo atual" valor={texto} erro={erro} onChange={(t) => { setTexto(t); setErro(null); }} />
        <button type="submit" className={botaoPrimario}>
          Começar
        </button>
      </form>
      <div className="flex flex-col items-center gap-1 text-center">
        {/* O exemplo troca tudo: quem já registrou algo sem informar o saldo não vê essa opção. */}
        {!temDados && (
          <>
            <p className="text-sm text-texto-suave">Quer ver como funciona antes?</p>
            <button type="button" onClick={carregarDemo} className={botaoFantasma}>
              Ver com dados de exemplo
            </button>
          </>
        )}
        <Link href="/sobre" className="inline-flex min-h-12 items-center px-2 text-sm text-texto-suave underline underline-offset-4 hover:text-texto">
          O que é o grana.app?
        </Link>
      </div>
    </main>
  );
}

function Folego() {
  const { ajuste, contas, metas, lancamentos, categorias, marcarContaPaga, marcarMetaGuardada, pularMeta, desfazerPulo, removerLancamento } = useGrana();
  const oferecerDesfazer = useDesfazer();
  const hoje = useHoje();
  const r = calcularFolego({ ajuste: ajuste!, contas, metas, lancamentos, hoje });
  const pendentes = contasPendentes(contas, lancamentos, hoje);
  // Metas (Fase 5): só aparecem para quem tem; sem meta, a seção é a mesma de antes.
  const metasDoMes = metasPendentes(metas, lancamentos, hoje);
  const temMetas = metas.length > 0;
  // A linha marcada sai da lista com o botão focado: o foco vai para o título da seção, e não se perde.
  const tituloVence = useRef<HTMLHeadingElement>(null);
  const tirarDaLista = (marcar: () => void) => {
    marcar();
    tituloVence.current?.focus();
  };

  // Guardar mais do que sobra depois das contas deixaria o mês no negativo: avisa antes, na própria linha.
  const sobraDepoisDasContas = r.saldo - r.contasPendentes;
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const avisoGuardar = useRef<HTMLParagraphElement>(null);
  const botoesGuardar = useRef(new Map<string, HTMLButtonElement | null>());
  /** Ao fechar o aviso com "Agora não", o foco volta a "Marcar como guardado" depois que o botão reaparece. */
  const focoPendente = useRef<string | null>(null);
  useEffect(() => {
    if (confirmando) {
      // O leitor de tela lê o aviso; a rolagem mostra também os dois botões, acima da barra de navegação.
      avisoGuardar.current?.focus({ preventScroll: true });
      avisoGuardar.current?.parentElement?.scrollIntoView?.({ block: 'nearest' }); // ausente no jsdom
    } else if (focoPendente.current) {
      botoesGuardar.current.get(focoPendente.current)?.focus();
      focoPendente.current = null;
    }
  }, [confirmando]);
  /** O aviso só vale enquanto a condição vale: se o dinheiro mudar e a meta passar a caber, ele some. */
  const avisoAberto = (m: Meta) => confirmando === m.id && m.valorMensal > sobraDepoisDasContas;

  function guardar(m: Meta) {
    if (m.valorMensal > sobraDepoisDasContas && !avisoAberto(m)) {
      setConfirmando(m.id);
      return;
    }
    const falta = m.valorMensal - sobraDepoisDasContas;
    setConfirmando(null);
    const id = marcarMetaGuardada(m.id, hoje);
    tituloVence.current?.focus();
    if (falta > 0 && id) {
      oferecerDesfazer(`${formatarBRL(m.valorMensal)} guardados para ${m.nome}. Faltam ${formatarBRL(falta)} para fechar o mês.`, () =>
        removerLancamento(id),
      );
    }
  }
  function naoAgora(m: Meta) {
    focoPendente.current = m.id;
    setConfirmando(null);
  }

  return (
    <main className={`${gradeTela} ${paddingInferiorMain}`}>
      {/* Coluna-âncora: a mesma sequência do celular, na mesma ordem (DESIGN.md › Layout). */}
      <div className="flex flex-col gap-8">
        <h1 className={tituloTela}>Seu fôlego</h1>

        <NumeroDoDia resumo={r} />

        <div className="flex flex-col gap-4">
          <ReguaFolego resumo={r} fimDoMes={ultimoDiaDoMes(hoje)} />
          {r.estado && (
            <div className="flex flex-col items-start gap-2">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <SeloEstado estado={r.estado} />
                {r.estimativa && (
                  <span className="inline-flex items-center gap-1 text-[0.8125rem] font-medium leading-[1.3] text-estimativa">
                    <span className="sr-only">, </span>
                    <Sprout size={14} strokeWidth={2} aria-hidden="true" />
                    Estimativa com {dias(r.diasDeDados)} de dados
                  </span>
                )}
              </p>
              <p>{fraseContexto(r)}</p>
            </div>
          )}
        </div>

        {r.estado === 'apertado' && (
          <section
            aria-labelledby="aviso-apertado"
            className="flex gap-3 rounded-[22px] border-l-4 border-apertado-fill bg-apertado-tint p-5"
          >
            <TriangleAlert size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-apertado-ink" />
            <div className="flex flex-col gap-1">
              <h2 id="aviso-apertado" className="font-semibold text-apertado-ink">
                Seu fôlego está curto
              </h2>
              <p>Dá para ajustar: olhe os gastos recentes e o que ainda vence este mês.</p>
              <Link href="/lancamentos" className={`${botaoFantasma} -ml-2 self-start`}>
                Ver onde ajustar
              </Link>
            </div>
          </section>
        )}

        <Link href="/lancamentos" className={botaoPrimario}>
          Registrar gasto
        </Link>
      </div>

      {/* Coluna de apoio: listas para consulta, sem ação primária, visualmente abaixo do número. */}
      <div className="mt-8 flex flex-col gap-8 lg:mt-0">
        <OndeMaisGastei itens={ondeMaisGastei(lancamentos, categorias, hoje)} hoje={hoje} temMetas={temMetas} />
        <section aria-labelledby="vence-este-mes" className="flex flex-col gap-3">
          <h2 id="vence-este-mes" ref={tituloVence} tabIndex={-1} className={`${tituloSecao} focus:outline-none`}>
            Ainda vence este mês
          </h2>
          {contas.length === 0 && !temMetas ? (
            <div className="flex flex-col items-start gap-1">
              <p className="max-w-[60ch] text-texto-suave">
                Você ainda não tem contas fixas. Aluguel, internet e assinaturas entram aqui e saem do cálculo antes da divisão por dia.
              </p>
              <Link href="/ajustes#secao-contas" className={`${botaoFantasma} -ml-2`}>
                Adicionar conta fixa
              </Link>
            </div>
          ) : pendentes.length === 0 && metasDoMes.length === 0 ? (
            <p className="max-w-[60ch] text-texto-suave">
              {fraseTudoEmDia(contas.length > 0, temMetas, metas.some((m) => puladaNoMes(m, hoje)))}
            </p>
          ) : (
            <ul className={`${cartao} flex flex-col divide-y divide-linha py-2`}>
              {pendentes.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-3 py-3">
                  <div className="flex min-w-0 flex-col">
                    <span className="font-semibold [overflow-wrap:anywhere]">{c.descricao}</span>
                    <span className="text-[0.8125rem] text-texto-suave">vence dia {c.diaVencimento}</span>
                  </div>
                  <div className="ml-auto flex flex-col items-end">
                    <span className="valor font-semibold">{formatarBRL(c.valor)}</span>
                    <button type="button" onClick={() => tirarDaLista(() => marcarContaPaga(c.id, hoje))} className={`${botaoFantasma} -mr-2 text-[0.8125rem]`}>
                      Marcar como paga<span className="sr-only">: {c.descricao}</span>
                    </button>
                  </div>
                </li>
              ))}
              {metasDoMes.map((m) => {
                const nome = descricaoGuardar(m.nome);
                return (
                  <li key={m.id} className="flex flex-col gap-1 py-3">
                    <div className="flex flex-wrap items-start justify-between gap-x-3">
                      <div className="flex min-w-0 flex-col">
                        <span className="font-semibold [overflow-wrap:anywhere]">{nome}</span>
                        <span className="text-[0.8125rem] text-texto-suave">meta de economia</span>
                      </div>
                      <span className="valor ml-auto font-semibold">{formatarBRL(m.valorMensal)}</span>
                    </div>
                    <div className="-mx-2 flex flex-wrap items-center justify-end gap-x-4">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmando(null);
                          tirarDaLista(() => pularMeta(m.id, hoje));
                          oferecerDesfazer(`${m.nome} fica para o mês que vem.`, () => desfazerPulo(m.id, hoje));
                        }}
                        className="inline-flex min-h-12 items-center rounded-[10px] px-2 text-[0.8125rem] font-semibold text-texto-suave hover:text-texto"
                      >
                        Pular este mês<span className="sr-only">: {nome}</span>
                      </button>
                      {!avisoAberto(m) && (
                        <button
                          type="button"
                          ref={(b) => {
                            botoesGuardar.current.set(m.id, b);
                          }}
                          onClick={() => guardar(m)}
                          className={`${botaoFantasma} text-[0.8125rem]`}
                        >
                          Marcar como guardado<span className="sr-only">: {nome}</span>
                        </button>
                      )}
                    </div>
                    {avisoAberto(m) && (
                      <div
                        className="flex flex-col gap-1 pt-1"
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') naoAgora(m);
                        }}
                      >
                        <p ref={avisoGuardar} tabIndex={-1} className="max-w-[60ch] text-[0.875rem] focus:outline-none">
                          {textoAvisoGuardar(m.valorMensal, sobraDepoisDasContas)}
                        </p>
                        <div className="-mx-2 flex flex-wrap items-center justify-end gap-x-4">
                          <button
                            type="button"
                            onClick={() => naoAgora(m)}
                            className="inline-flex min-h-12 items-center rounded-[10px] px-2 text-[0.8125rem] font-semibold text-texto-suave hover:text-texto"
                          >
                            Agora não<span className="sr-only">: {nome}</span>
                          </button>
                          <button type="button" onClick={() => guardar(m)} className={`${botaoFantasma} text-[0.8125rem]`}>
                            Guardar mesmo assim<span className="sr-only">: {nome}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <UltimosLancamentos lancamentos={lancamentos} categorias={categorias} />
      </div>
    </main>
  );
}

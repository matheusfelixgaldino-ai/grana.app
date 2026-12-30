'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CalendarCheck, Sprout } from 'lucide-react';
import { ERRO_VALOR } from '@/components/CampoValor';
import { CaixaNegativo } from '@/components/CaixaNegativo';
import { CampoValorDestaque } from '@/components/CampoValorDestaque';
import { useDesfazer } from '@/components/Desfazer';
import { NumeroDoDia } from '@/components/NumeroDoDia';
import { OndeMaisGastei } from '@/components/OndeMaisGastei';
import { ondeMaisGastei } from '@/lib/categorias/resumo';
import { PainelMes } from '@/components/PainelMes';
import { ReguaFolego } from '@/components/ReguaFolego';
import { SeloEstado } from '@/components/SeloEstado';
import { UltimosLancamentos } from '@/components/UltimosLancamentos';
import { botaoBloco, botaoFantasma, botaoSecundario, cartaoInicio, colunaTela, larguraInicio, paddingInferiorMain, tituloSecao, tituloTela } from '@/components/estilos';
import { sincronizar, useGrana } from '@/lib/dados/store';
import { temDadosProprios } from '@/lib/landing/exemplo';
import { useHidratado } from '@/lib/dados/useHidratado';
import { formatarDataCurta, nomeDoMes, ultimoDiaDoMes, type DataISO } from '@/lib/datas';
import { useHoje } from '@/lib/dados/useHoje';
import { formatarBRL, parseSaldoBRL } from '@/lib/dinheiro';
import { calcularFolego, contasPendentes, metasLevamOResto, sobraDepoisDasContas } from '@/lib/folego/calculo';
import { descricaoGuardar, metasPendentes, puladaNoMes } from '@/lib/metas/calculo';
import type { ContaPendente, Meta, ResumoFolego } from '@/lib/folego/tipos';
import { REGISTRAR } from '@/lib/registrar';
import { useEntrada } from '@/lib/movimento/inicio';
import { luzDoCartao } from '@/lib/movimento/luz';
import { encurtar } from '@/lib/texto';

/** Ação de apoio de uma linha, ao lado da principal. */
const acaoSuave = 'inline-flex min-h-12 items-center rounded-[10px] px-2 text-[0.8125rem] font-semibold text-texto-suave hover:text-texto';

const dias = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`;

/** O que sai do saldo antes do R$ por dia: "contas do mês", "gastos agendados" ou os dois. Vazio = nada. */
function compromissos(r: ResumoFolego, contas: string): string[] {
  return [r.contasPendentes > 0 && `as ${contas}`, r.reservados > 0 && 'os gastos agendados'].filter((p): p is string => Boolean(p));
}
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function fraseContexto(r: ResumoFolego, temAtraso: boolean): string {
  if (metasLevamOResto(r)) return 'Suas metas levam o que sobra do mês. Se precisar desse dinheiro, dá para pular uma este mês.';
  const saem = maiuscula(compromissos(r, temAtraso ? 'contas a pagar' : 'contas do mês').join(' e '));
  // Sem contas, quem está em zero ou no negativo é o próprio saldo: a frase não culpa contas que não existem.
  if (r.disponivel <= 0 && !saem) {
    return `Seu saldo está ${r.saldo < 0 ? 'no negativo' : 'em zero'}. Quando entrar dinheiro, registre em Lançamentos e o número muda.`;
  }
  if (r.disponivel === 0) return `${saem} levam todo o seu saldo.`;
  if (r.disponivel < 0) return `${saem} já passam do seu saldo.`;
  if (r.diasFaltando > 0) return `No ritmo atual, o dinheiro acaba ${dias(r.diasFaltando)} antes do fim do mês.`;
  if (r.diasSobra > 0) return `No ritmo atual, ${r.diasSobra === 1 ? 'sobra' : 'sobram'} ${dias(r.diasSobra)} no fim do mês.`;
  return 'No ritmo atual, o dinheiro chega certinho ao fim do mês.';
}

/**
 * Quando a conta vence ou venceu. O atraso é dito em texto, nunca só pela cor. Atraso de um ano ou mais leva o ano:
 * sem ele, "30/12" valeria para dois meses.
 */
function textoVencimento({ venceEm, atrasada }: ContaPendente, hoje: DataISO): string {
  if (!atrasada) return `${venceEm < hoje ? 'venceu' : 'vence'} dia ${Number(venceEm.slice(8))}`;
  const umAnoAtras = `${Number(hoje.slice(0, 4)) - 1}${hoje.slice(4)}`;
  return `venceu em ${formatarDataCurta(venceEm)}${venceEm <= umAnoAtras ? `/${venceEm.slice(0, 4)}` : ''}`;
}

/** Aviso antes de guardar uma contribuição maior do que sobra depois das contas e dos gastos agendados (sobra pode ser zero ou negativa). */
function textoAvisoGuardar(valor: number, r: ResumoFolego): string {
  const sobra = sobraDepoisDasContas(r);
  const saem = compromissos(r, 'contas');
  const depois = `Depois ${(saem.length ? saem : ['as contas']).map((p) => `d${p}`).join(' e ')}`;
  const guardar = `Guardar ${formatarBRL(valor)} agora`;
  if (sobra > 0) {
    return `${depois}, ${sobra === 100 ? 'sobra' : 'sobram'} ${formatarBRL(sobra)}. ${guardar} deixa faltando ${formatarBRL(valor - sobra)} para fechar o mês.`;
  }
  if (sobra === 0) return `${saem.length ? `${depois}, não sobra nada` : 'Seu saldo está em zero'}. ${guardar} deixa faltando ${formatarBRL(valor)} para fechar o mês.`;
  return `${saem.length ? `${maiuscula(saem.join(' e '))} já passam do seu saldo` : 'Seu saldo está negativo'} em ${formatarBRL(-sobra)}. ${guardar} aumenta o que falta para ${formatarBRL(valor - sobra)}.`;
}

/**
 * "Ainda vence este mês" sem nada pendente: destaque e, só com contas fixas, a frase que o explica.
 * Meta pulada não foi guardada: o texto não diz que foi.
 */
function tudoEmDia(temContas: boolean, temMetas: boolean, algumaPulada: boolean): { destaque: string; frase?: string } {
  if (!temMetas) return { destaque: 'Tudo pago este mês', frase: 'Nenhuma conta fixa vence até o fim do mês.' };
  if (!temContas) return { destaque: algumaPulada ? 'Nada mais para guardar este mês.' : 'Tudo guardado este mês.' };
  return { destaque: algumaPulada ? 'Tudo pago, e nada mais para guardar este mês.' : 'Tudo pago e guardado este mês.' };
}

function TudoEmDia({ destaque, frase }: { destaque: string; frase?: string }) {
  return (
    <div className="flex items-center gap-3.5">
      <span aria-hidden="true" className="inline-flex size-12 shrink-0 items-center justify-center rounded-[16px] bg-folgado-tint text-folgado-ink">
        <CalendarCheck size={20} strokeWidth={2} />
      </span>
      <div className="flex min-w-0 flex-col">
        <p className="font-semibold">{destaque}</p>
        {frase && <p className="text-texto-suave">{frase}</p>}
      </div>
    </div>
  );
}

export default function Inicio() {
  const hidratado = useHidratado();
  const ajuste = useGrana((s) => s.ajuste);
  const demo = useGrana((s) => s.demo);
  /** Há texto no primeiro saldo: a tela não troca sozinha se o saldo chegar de outra aba. */
  const [digitando, setDigitando] = useState(false);

  if (!hidratado) {
    return (
      <main aria-busy="true" className={`${colunaTela} ${paddingInferiorMain}`}>
        <p className="sr-only">Carregando…</p>
      </main>
    );
  }
  return ajuste === null || digitando ? <PrimeiroSaldo jaInformado={ajuste !== null && !demo} onDigitar={setDigitando} /> : <Folego />;
}

function LinkSobre() {
  return (
    <Link href="/sobre" className="inline-flex min-h-12 items-center self-center rounded-[10px] px-2 text-center text-sm text-texto-suave underline underline-offset-4 hover:text-texto">
      O que é o grana.app?
    </Link>
  );
}

function PrimeiroSaldo({ jaInformado, onDigitar }: { jaInformado: boolean; onDigitar(digitando: boolean): void }) {
  const definirSaldo = useGrana((s) => s.definirSaldo);
  const carregarDemo = useGrana((s) => s.carregarDemo);
  const temDados = useGrana(temDadosProprios);
  const [texto, setTexto] = useState('');
  const [noNegativo, setNoNegativo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  function enviar(e: FormEvent) {
    e.preventDefault();
    const centavos = parseSaldoBRL(texto, noNegativo);
    if (centavos === null) return setErro(ERRO_VALOR);
    onDigitar(false);
    definirSaldo(centavos);
  }

  return (
    <main className={`mx-auto flex w-full max-w-[592px] flex-col gap-4 px-4 pt-2 lg:max-w-[640px] lg:pt-7 ${paddingInferiorMain}`}>
      {/* O cartão principal do Início, com a pergunta no lugar do número: depois de "Começar", ele vira a resposta. */}
      <div className="bloco-principal flex flex-col gap-5 rounded-[26px] p-6">
        <div className="flex flex-col gap-2">
          <h1 className={`${tituloTela} text-bloco-texto`}>Quanto você tem hoje?</h1>
          <p className="text-bloco-texto-suave">
            Some o que está na conta e na carteira. A gente divide pelo resto do mês e te diz quanto dá para gastar por dia.
          </p>
        </div>
        <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <CampoValorDestaque id="saldo-inicial" label="Saldo atual" saldo valor={texto} erro={erro} noBloco onChange={(t) => { setTexto(t); setErro(null); onDigitar(t !== ''); }} />
            <CaixaNegativo id="saldo-inicial-negativo" marcada={noNegativo} onChange={setNoNegativo} noBloco />
          </div>
          <button type="submit" className={botaoBloco}>
            Começar
          </button>
        </form>
      </div>
      {/* O exemplo troca tudo: quem já registrou algo sem informar o saldo não vê essa opção, só o link. */}
      {jaInformado ? (
        <div className={`${cartaoInicio} flex flex-col gap-3`}>
          <p role="status">Você já informou um saldo em outra aba ou em Ajustes. Tocar em &quot;Começar&quot; troca aquele por este.</p>
          <button type="button" onClick={() => onDigitar(false)} className={botaoSecundario}>
            Ficar com o saldo já informado
          </button>
        </div>
      ) : temDados ? (
        <LinkSobre />
      ) : (
        <div className={`${cartaoInicio} flex flex-col gap-3 pb-3`}>
          <p>Quer ver como funciona antes?</p>
          <button type="button" onClick={() => { onDigitar(false); carregarDemo(); }} className={botaoSecundario}>
            Ver com dados de exemplo
          </button>
          <LinkSobre />
        </div>
      )}
    </main>
  );
}

function Folego() {
  const { ajuste, contas, metas, lancamentos, categorias, marcarContaPaga, marcarMetaGuardada, pularMeta, desfazerPulo, removerLancamento } = useGrana();
  const oferecerDesfazer = useDesfazer();
  const grade = useRef<HTMLDivElement>(null);
  useEntrada(grade);
  const hoje = useHoje();
  const r = calcularFolego({ ajuste: ajuste!, contas, metas, lancamentos, hoje });
  const pendentes = contasPendentes(contas, lancamentos, hoje);
  const temAtraso = pendentes.some((p) => p.atrasada);
  // Metas (Fase 5): só aparecem para quem tem; sem meta, a seção é a mesma de antes.
  const metasDoMes = metasPendentes(metas, lancamentos, hoje);
  const temMetas = metas.length > 0;
  // A linha marcada sai da lista com o botão focado: o foco vai para o título da seção, e não se perde.
  const tituloVence = useRef<HTMLHeadingElement>(null);
  const tirarDaLista = (marcar: () => void) => {
    marcar();
    tituloVence.current?.focus();
  };

  function pagar({ conta, mes, venceEm, atrasada }: ContaPendente, jaSaiuDoSaldo = false) {
    // Outra aba pode ter pago um instante antes: a linha some, sem pagar de novo.
    sincronizar();
    const agora = useGrana.getState();
    if (!contasPendentes(agora.contas, agora.lancamentos, hoje).some((p) => p.conta.id === conta.id && p.mes === mes)) return;
    let id: string | undefined;
    tirarDaLista(() => {
      id = marcarContaPaga(conta.id, hoje, { mes, jaSaiuDoSaldo });
    });
    const nome = `"${encurtar(conta.descricao)}"${atrasada ? ` de ${nomeDoMes(venceEm)}` : ''}`;
    const mensagem = jaSaiuDoSaldo ? `${nome} quitada. Seu saldo não mudou.` : `${nome} marcada como paga`;
    if (id) oferecerDesfazer(mensagem, () => removerLancamento(id!), 'outra', true);
  }

  // Guardar mais do que sobra depois das contas deixaria o mês no negativo: avisa antes, na própria linha.
  const sobra = sobraDepoisDasContas(r);
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const avisoGuardar = useRef<HTMLParagraphElement>(null);
  const botoesGuardar = useRef(new Map<string, HTMLButtonElement | null>());
  /** Ao fechar o aviso com "Agora não", o foco volta a "Marcar como guardado" depois que o botão reaparece. */
  const focoPendente = useRef<string | null>(null);
  useEffect(() => {
    if (confirmando) {
      // O leitor de tela lê o aviso; a rolagem mostra também os dois botões, acima da pílula de navegação.
      avisoGuardar.current?.focus({ preventScroll: true });
      avisoGuardar.current?.parentElement?.scrollIntoView?.({ block: 'nearest' }); // ausente no jsdom
    } else if (focoPendente.current) {
      botoesGuardar.current.get(focoPendente.current)?.focus();
      focoPendente.current = null;
    }
  }, [confirmando]);
  /** O aviso só vale enquanto a condição vale: se o dinheiro mudar e a meta passar a caber, ele some. */
  const avisoAberto = (m: Meta) => confirmando === m.id && m.valorMensal > sobra;

  function guardar(m: Meta) {
    sincronizar();
    const agora = useGrana.getState();
    if (!metasPendentes(agora.metas, agora.lancamentos, hoje).some((p) => p.id === m.id)) return;
    if (m.valorMensal > sobra && !avisoAberto(m)) {
      setConfirmando(m.id);
      return;
    }
    const falta = m.valorMensal - sobra;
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
    <main className={`${larguraInicio} pt-2 lg:pt-7 ${paddingInferiorMain}`}>
      <h1 className={`${tituloTela} mb-5 lg:text-[2rem]`}>Seu fôlego</h1>

      {/*
        12 colunas a partir de 1024px: o principal em 7, com a altura do próprio conteúdo, ao lado de duas linhas de 5 (contas
        e "Onde mais foi"); o resto na largura toda. Abaixo disso, uma coluna na mesma ordem (DESIGN.md › Layout).
      */}
      <div ref={grade} className="flex flex-col gap-4 lg:grid lg:grid-cols-12 lg:grid-rows-[auto_1fr]">
        <div data-testid="cartao-principal" {...luzDoCartao} className="bloco-principal flex flex-col rounded-[26px] p-6 lg:col-span-7 lg:row-span-2 lg:self-start">
          <NumeroDoDia resumo={r} />
          <div className="mt-[22px]">
            <ReguaFolego resumo={r} fimDoMes={ultimoDiaDoMes(hoje)} noBloco />
          </div>
          <div className="flex flex-col gap-5 pt-5 lg:flex-row lg:items-end lg:justify-between">
            {r.estado && (
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <SeloEstado estado={r.estado} noBloco />
                  {r.estimativa && (
                    <span className="inline-flex items-center gap-1 text-[0.8125rem] font-medium leading-[1.3] text-bloco-texto-suave">
                      <span className="sr-only">, </span>
                      <Sprout size={14} strokeWidth={2} aria-hidden="true" />
                      Estimativa com {dias(r.diasDeDados)} de dados
                    </span>
                  )}
                </p>
                <p className="text-bloco-texto">{fraseContexto(r, temAtraso)}</p>
              </div>
            )}
            <Link href={REGISTRAR} className={`${botaoBloco} lg:ml-auto lg:w-auto lg:shrink-0 lg:whitespace-nowrap`}>
              Registrar gasto
            </Link>
          </div>
          {/* Depois do botão: no celular, "Registrar gasto" aparece inteiro acima da pílula sem rolar. */}
          {r.estado === 'apertado' && (
            <section aria-labelledby="aviso-apertado" className="mt-5 flex flex-col rounded-[14px] bg-bloco-trilho px-4 pt-3 pb-1 text-bloco-texto">
              <h2 id="aviso-apertado" className="font-semibold text-bloco-apertado">
                Seu fôlego está curto
              </h2>
              <p>
                {contas.length === 0 && !temMetas
                  ? 'Dá para ajustar: olhe os gastos recentes.'
                  : `Dá para ajustar: olhe os gastos recentes e o que ainda ${temAtraso ? 'falta pagar' : 'vence este mês'}.`}
              </p>
              <Link
                href="/lancamentos"
                className="-ml-2 inline-flex min-h-12 items-center self-start rounded-[10px] px-2 font-semibold underline underline-offset-4"
              >
                Ver onde ajustar
              </Link>
            </section>
          )}
        </div>

        <section aria-labelledby="vence-este-mes" className={`${cartaoInicio} flex flex-col gap-3 lg:col-span-5`}>
          <h2 id="vence-este-mes" ref={tituloVence} tabIndex={-1} className={`${tituloSecao} focus:outline-none`}>
            {temAtraso ? 'Ainda falta pagar' : 'Ainda vence este mês'}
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
            <TudoEmDia {...tudoEmDia(contas.length > 0, temMetas, metas.some((m) => puladaNoMes(m, hoje)))} />
          ) : (
            <ul className="-mb-3 flex flex-col divide-y divide-linha">
              {pendentes.map((p) => {
                const { conta: c } = p;
                const chave = `${c.id}|${p.mes}`;
                const vencimento = textoVencimento(p, hoje);
                // O mesmo nome pode estar em dois meses: o vencimento diz ao leitor de tela qual é a linha.
                const marcar = (
                  <button type="button" onClick={() => pagar(p)} className={`${botaoFantasma} text-[0.8125rem] ${p.atrasada ? '' : '-mr-2'}`}>
                    Marcar como paga<span className="sr-only">: {c.descricao}, {vencimento}</span>
                  </button>
                );
                if (!p.atrasada) {
                  return (
                    <li key={chave} className="flex flex-wrap items-center justify-between gap-x-3 py-3">
                      <div className="flex min-w-0 flex-col">
                        <span className="font-semibold [overflow-wrap:anywhere]">{c.descricao}</span>
                        <span className="text-[0.8125rem] text-texto-suave">{vencimento}</span>
                      </div>
                      <div className="ml-auto flex flex-col items-end">
                        <span className="valor font-semibold">{formatarBRL(c.valor)}</span>
                        {marcar}
                      </div>
                    </li>
                  );
                }
                // Duas ações, como na linha da meta: elas ficam embaixo, à direita.
                return (
                  <li key={chave} className="flex flex-col gap-1 py-3">
                    <div className="flex flex-wrap items-start justify-between gap-x-3">
                      <div className="flex min-w-0 flex-col">
                        <span className="font-semibold [overflow-wrap:anywhere]">{c.descricao}</span>
                        <span className="text-[0.8125rem] text-texto-suave">Atrasada: {vencimento}</span>
                      </div>
                      <span className="valor ml-auto font-semibold">{formatarBRL(c.valor)}</span>
                    </div>
                    <div className="-mx-2 flex flex-wrap items-center justify-end gap-x-4">
                      <button type="button" onClick={() => pagar(p, true)} className={acaoSuave}>
                        Já tinha saído do saldo<span className="sr-only">: {c.descricao}, {vencimento}</span>
                      </button>
                      {marcar}
                    </div>
                  </li>
                );
              })}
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
                        className={acaoSuave}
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
                          {textoAvisoGuardar(m.valorMensal, r)}
                        </p>
                        <div className="-mx-2 flex flex-wrap items-center justify-end gap-x-4">
                          <button
                            type="button"
                            onClick={() => naoAgora(m)}
                            className={acaoSuave}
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

        <OndeMaisGastei itens={ondeMaisGastei(lancamentos, categorias, hoje)} hoje={hoje} temMetas={temMetas} className="lg:col-span-5" />
        <PainelMes resumo={r} ajuste={ajuste!} lancamentos={lancamentos} hoje={hoje} temMetas={temMetas} className="lg:col-span-12" />
        <UltimosLancamentos lancamentos={lancamentos} categorias={categorias} hoje={hoje} className="lg:col-span-12" />
      </div>
    </main>
  );
}

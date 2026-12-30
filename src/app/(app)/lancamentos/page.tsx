'use client';

import { Suspense, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { CamposLancamento, ERRO_ANO, categoriaDosCampos, descricaoDosCampos, type ValoresLancamento } from '@/components/CamposLancamento';
import { useDesfazer } from '@/components/Desfazer';
import { ERRO_VALOR } from '@/components/CampoValor';
import { Historico } from '@/components/Historico';
import { IconeCategoria } from '@/components/IconeCategoria';
import { OrcamentoCategoria } from '@/components/OrcamentoCategoria';
import { categoriaDe, ehGastoVariavel } from '@/lib/categorias/regras';
import { botaoFantasma, botaoPrimario, cartaoLancamentos, larguraInicio, paddingInferiorMain, tituloPagina } from '@/components/estilos';
import { maisRecentes } from '@/lib/dados/ordenar';
import { useGrana, type EdicaoLancamento } from '@/lib/dados/store';
import { dataComAno, primeirosDias } from '@/lib/dados/porDia';
import type { FraseDeSalvo } from '@/lib/dados/fraseDeSalvo';
import { useGravacao } from '@/lib/dados/useGravacao';
import { useHidratado } from '@/lib/dados/useHidratado';
import { useHoje } from '@/lib/dados/useHoje';
import { dataAceita, type DataISO } from '@/lib/datas';
import { parseValorBRL } from '@/lib/dinheiro';
import { calcularFolego } from '@/lib/folego/calculo';
import { lerNumeroDoDia } from '@/lib/folego/leitura';
import { ficaReservado } from '@/lib/folego/saldo';
import { useFocoAoRegistrar } from '@/lib/registrar';
import { encurtar } from '@/lib/texto';
import type { Lancamento } from '@/lib/folego/tipos';
import { anotarRegistro, esquecerRegistro } from '@/lib/movimento/inicio';
import { useAlturaDoAviso } from '@/lib/alturaDoAviso';
import { useCabeNaJanela } from '@/lib/useCabeNaJanela';

function Carregando() {
  return (
    <main aria-busy="true" className={`${larguraInicio} ${paddingInferiorMain}`}>
      <p className="sr-only">Carregando…</p>
    </main>
  );
}

export default function Lancamentos() {
  const hidratado = useHidratado();
  if (!hidratado) return <Carregando />;
  // O filtro (?categoria=) lê a URL: no build estático, isso precisa de um Suspense (docs do Next 16 › useSearchParams).
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  );
}

const completar = (f: FraseDeSalvo, fim: string): FraseDeSalvo => ({ salvo: f.salvo + fim, semSalvar: f.semSalvar + fim });

/** O número do Início logo depois de salvar, pela mesma regra dele. Sem saldo informado, não há número. */
function numeroAgora(hoje: DataISO): string {
  const { ajuste, contas, metas, lancamentos } = useGrana.getState();
  return ajuste ? lerNumeroDoDia(calcularFolego({ ajuste, contas, metas, lancamentos, hoje })).aviso : '';
}

function Conteudo() {
  const { ajuste, contas, metas, lancamentos, categorias, adicionarLancamento, editarLancamento, removerLancamento, restaurarLancamento } = useGrana();
  const oferecerDesfazer = useDesfazer();
  const idFiltro = useSearchParams()?.get('categoria');
  const filtro = categorias.find((c) => c.id === idFiltro) ?? null;
  /** A categoria do filtro estava aberta e saiu dos dados: a tela volta a mostrar tudo e diz por quê. */
  const [ultimoFiltro, setUltimoFiltro] = useState<string | null>(null);
  if (filtro && filtro.id !== ultimoFiltro) setUltimoFiltro(filtro.id);
  const filtroSumiu = !filtro && idFiltro !== null && idFiltro === ultimoFiltro;
  // O orçamento aberto saiu com o foco nele: vai para o título do histórico.
  useEffect(() => {
    if (filtroSumiu && document.activeElement === document.body) document.getElementById('titulo-historico')?.focus();
  }, [filtroSumiu]);
  const noFiltro = (l: Lancamento) => !filtro || (ehGastoVariavel(l) && categoriaDe(l, categorias).id === filtro.id);
  const visiveis = lancamentos.filter(noFiltro);
  const hoje = useHoje();
  const [valores, setValores] = useState<ValoresLancamento>({ tipo: 'gasto', valor: '', descricao: '', escolha: null, data: hoje });
  const mudar = (dados: Partial<ValoresLancamento>) => setValores((v) => ({ ...v, ...dados }));
  const { tipo, data } = valores;
  const { sugerida, categoriaId } = categoriaDosCampos(valores, lancamentos, categorias);
  // Virada do dia com o app aberto: a data que ainda era "hoje" acompanha; uma data escolhida fica.
  const [hojeAnterior, setHojeAnterior] = useState(hoje);
  if (hoje !== hojeAnterior) {
    setHojeAnterior(hoje);
    if (data === hojeAnterior) mudar({ data: hoje });
  }
  const [erros, setErros] = useState<{ valor?: string; data?: string }>({});
  /** O aviso traz o número do dia: vale enquanto nada de que ele depende mudar (edição, remoção, Desfazer, virada do dia…). */
  const [avisado, setAvisado] = useState<{ frase: FraseDeSalvo; base: unknown[] } | null>(null);
  const salvou = useGravacao() === 'ok';
  const aviso = avisado && [ajuste, contas, metas, lancamentos, hoje].every((x, i) => x === avisado.base[i]) ? avisado.frase[salvou ? 'salvo' : 'semSalvar'] : '';
  const IconeAviso = salvou ? CircleCheck : CircleAlert;
  const [salvo, setSalvo] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const campoValor = useRef<HTMLInputElement>(null);
  const campoData = useRef<HTMLInputElement>(null);
  useFocoAoRegistrar(campoValor);
  const avisoSalvo = useRef<HTMLParagraphElement>(null);
  // No celular, o aviso fica embaixo do "Salvar", atrás da pílula de navegação: rola só o que falta para ele aparecer.
  // Uma vez por registro: voltar à tela com o aviso ainda ali não rola de novo.
  const avisoVisto = useRef<string | null>(null);
  useEffect(() => {
    if (!aviso || avisoVisto.current === salvo) return;
    avisoVisto.current = salvo;
    avisoSalvo.current?.scrollIntoView?.({ block: 'nearest' }); // ausente no jsdom
  }, [aviso, salvo]);
  const alturaDoAviso = useAlturaDoAviso();
  const cabe = useCabeNaJanela(form, 24 + alturaDoAviso);
  // O link do Início leva a #historico (orçamento e lista), mas ele só existe depois da hidratação: rola ao montar com o filtro.
  const temFiltro = filtro !== null;
  // No desktop o histórico já está à vista, na coluna da direita: só rola se o começo estiver fora da tela.
  useEffect(() => {
    const inicio = document.getElementById('historico');
    if (!temFiltro || window.location.hash !== '#historico' || !inicio) return;
    if (inicio.getBoundingClientRect().top > window.innerHeight * 0.6) inicio.scrollIntoView();
  }, [temFiltro]);

  function salvar(e: FormEvent) {
    e.preventDefault();
    const centavos = parseValorBRL(valores.valor);
    const novos = { valor: centavos === null ? ERRO_VALOR : undefined, data: dataAceita(data) ? undefined : ERRO_ANO };
    setErros(novos);
    if (centavos === null || novos.data) {
      setAvisado(null);
      if (novos.data) (novos.valor ? campoValor : campoData).current?.focus();
      return;
    }
    adicionarLancamento({
      tipo,
      valor: centavos,
      data,
      descricao: descricaoDosCampos(valores),
      ...(tipo === 'gasto' && { categoriaId }),
    });
    const novo = useGrana.getState().lancamentos.at(-1)!;
    anotarRegistro(novo.id);
    setSalvo(novo.id);
    mudar({ valor: '', descricao: '', escolha: null });
    const reservado = ficaReservado(novo, hoje);
    const onde: FraseDeSalvo = noFiltro(novo)
      ? {
          semSalvar: 'Este lançamento ainda não foi salvo',
          // Com outra data, a linha pode ficar além das que aparecem: o aviso diz em que dia ela está.
          salvo: `Lançamento salvo${data === hoje ? '' : ` em ${dataComAno(data, hoje)}`}${reservado ? '. O valor fica reservado até lá.' : ''}`,
        }
      : completar(foraDoFiltro(novo), reservado ? ` O valor fica reservado até ${dataComAno(data, hoje)}.` : '');
    const numero = numeroAgora(hoje);
    const comNumero = (texto: string) => (numero ? `${texto.replace(/\.$/, '')}. ${numero}` : texto);
    const s = useGrana.getState();
    setAvisado({ frase: { salvo: comNumero(onde.salvo), semSalvar: comNumero(onde.semSalvar) }, base: [s.ajuste, s.contas, s.metas, s.lancamentos, hoje] });
  }

  /** Onde foi parar um lançamento que o filtro não mostra. */
  const foraDoFiltro = (l: Lancamento): FraseDeSalvo => {
    const resto = `. O histórico está mostrando só ${filtro?.nome}.`;
    if (!ehGastoVariavel(l)) return { salvo: `Entrada salva${resto}`, semSalvar: `A entrada ainda não foi salva${resto}` };
    const categoria = categoriaDe(l, categorias).nome;
    return { salvo: `Salvo em ${categoria}${resto}`, semSalvar: `O gasto em ${categoria} ainda não foi salvo${resto}` };
  };

  function editar(l: Lancamento, dados: EdicaoLancamento, limite: number): FraseDeSalvo | null | false {
    editarLancamento(l.id, dados);
    const agora = useGrana.getState().lancamentos;
    const novo = agora.find((x) => x.id === l.id);
    if (!novo) return false; // removido em outra aba um instante antes
    if (!noFiltro(novo)) return foraDoFiltro(novo);
    if (primeirosDias(maisRecentes(agora.filter(noFiltro)), limite).includes(novo)) return null;
    const resto = `em ${dataComAno(novo.data, hoje)}. Para ver, toque em "Mostrar mais antigos".`;
    return { salvo: `Lançamento salvo ${resto}`, semSalvar: `A mudança ainda não foi salva. O lançamento ficou ${resto}` };
  }

  function remover(l: Lancamento) {
    removerLancamento(l.id);
    esquecerRegistro(l.id);
    oferecerDesfazer(`"${encurtar(l.descricao)}" removido`, () => restaurarLancamento(l), 'remocao');
  }

  const historico = (cabecalho?: ReactNode) => (
    <Historico
      lancamentos={visiveis}
      categorias={categorias}
      hoje={hoje}
      salvo={salvo}
      onRemover={remover}
      onEditar={editar}
      vazio={
        filtro
          ? `Nenhum gasto em ${filtro.nome} ainda. Quando você registrar um, ele aparece aqui.`
          : 'Nenhum lançamento ainda. Registre o primeiro gasto no formulário e ele aparece aqui.'
      }
    >
      {cabecalho}
    </Historico>
  );

  return (
    <main className={`${larguraInicio} pt-2 lg:pt-7 ${paddingInferiorMain}`}>
      <h1 className={tituloPagina}>Lançamentos</h1>
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-12">
        <div className="lg:col-span-5">
          {/* A partir de 1024px acompanha a rolagem, se couber inteiro: senão o "Salvar" ficaria fora da tela. */}
          <form ref={form} onSubmit={salvar} noValidate style={alturaDoAviso ? { top: 24 + alturaDoAviso } : undefined} className={`${cartaoLancamentos} flex flex-col gap-3 lg:gap-5 ${cabe ? 'lg:sticky lg:top-[24px]' : ''}`}>
            <CamposLancamento
              valores={valores}
              onMudar={(dados) => {
                mudar(dados);
                setErros((x) => ({ ...x, ...('valor' in dados && { valor: undefined }), ...('data' in dados && { data: undefined }) }));
              }}
              categorias={categorias}
              categoriaId={categoriaId}
              sugerida={sugerida}
              erros={erros}
              refValor={campoValor}
              refData={campoData}
              dataPadrao={hoje}
              acao={
                <button type="submit" className={`${botaoPrimario} max-lg:w-auto max-lg:flex-[1_1_5.5rem] max-lg:px-4`}>
                  Salvar
                </button>
              }
            />
            <p
              ref={avisoSalvo}
              role="status"
              className={`-my-2 flex min-h-5 items-start gap-1.5 text-[0.8125rem] font-semibold ${salvou ? 'text-folgado-ink' : 'text-apertado-ink'} ${aviso ? 'opacity-100 transition-opacity duration-200' : 'opacity-0'}`}
            >
              {aviso && <IconeAviso size={16} aria-hidden="true" className="mt-0.5 shrink-0" />}
              {aviso}
            </p>
          </form>
        </div>

        <div id="historico" className="flex scroll-mt-6 flex-col gap-4 lg:col-span-7">
          {/* Uma posição só, com ou sem filtro: se a categoria sair em outra aba, o histórico não é remontado. */}
          <OrcamentoCategoria
            key={idFiltro ?? ''}
            categoria={filtro}
            historico={(definir) =>
              historico(
                filtro ? (
                  <>
                    <p className="flex items-center gap-2 pt-1 font-semibold">
                      <IconeCategoria categoria={filtro} tamanho="sm" />
                      <span className="min-w-0 [overflow-wrap:anywhere]">Gastos em {filtro.nome}, de todos os meses</span>
                    </p>
                    <div className="-mb-2 flex flex-wrap items-center gap-x-6">
                      <Link href="/lancamentos" className={`${botaoFantasma} -mx-2`}>
                        Ver todos os lançamentos
                      </Link>
                      {definir}
                    </div>
                  </>
                ) : (
                  <p role="status" className="text-[0.8125rem] font-semibold text-texto-suave empty:-mt-1">
                    {filtroSumiu && 'Esta categoria não existe mais. Ela pode ter sido excluída em outra aba.'}
                  </p>
                ),
              )
            }
          />
        </div>
      </div>
    </main>
  );
}

'use client';

import { Suspense, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CircleCheck } from 'lucide-react';
import { Campo } from '@/components/Campo';
import { useDesfazer } from '@/components/Desfazer';
import { ERRO_VALOR } from '@/components/CampoValor';
import { CampoValorDestaque } from '@/components/CampoValorDestaque';
import { Historico } from '@/components/Historico';
import { IconeCategoria } from '@/components/IconeCategoria';
import { OrcamentoCategoria } from '@/components/OrcamentoCategoria';
import { SeletorCategoria } from '@/components/SeletorCategoria';
import { SeletorTipo } from '@/components/SeletorTipo';
import { ID_OUTROS } from '@/lib/categorias/catalogo';
import { categoriaDe, ehGastoVariavel, sugerirCategoria } from '@/lib/categorias/regras';
import { botaoFantasma, botaoPrimario, cartaoLancamentos, larguraInicio, paddingInferiorMain, tituloPagina } from '@/components/estilos';
import { useGrana } from '@/lib/dados/store';
import { dataComAno } from '@/lib/dados/porDia';
import { useHidratado } from '@/lib/dados/useHidratado';
import { useHoje } from '@/lib/dados/useHoje';
import type { DataISO } from '@/lib/datas';
import { parseValorBRL } from '@/lib/dinheiro';
import { calcularFolego } from '@/lib/folego/calculo';
import { lerNumeroDoDia } from '@/lib/folego/leitura';
import { ficaReservado } from '@/lib/folego/saldo';
import { useFocoAoRegistrar } from '@/lib/registrar';
import { encurtar } from '@/lib/texto';
import type { Lancamento } from '@/lib/folego/tipos';
import { anotarRegistro, esquecerRegistro } from '@/lib/movimento/inicio';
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

/** O número do Início logo depois de salvar, pela mesma regra dele. Sem saldo informado, não há número. */
function numeroAgora(hoje: DataISO): string {
  const { ajuste, contas, metas, lancamentos } = useGrana.getState();
  return ajuste ? lerNumeroDoDia(calcularFolego({ ajuste, contas, metas, lancamentos, hoje })).aviso : '';
}

function Conteudo() {
  const { lancamentos, categorias, adicionarLancamento, removerLancamento, restaurarLancamento } = useGrana();
  const oferecerDesfazer = useDesfazer();
  const idFiltro = useSearchParams()?.get('categoria');
  const filtro = categorias.find((c) => c.id === idFiltro) ?? null;
  const visiveis = filtro
    ? lancamentos.filter((l) => ehGastoVariavel(l) && categoriaDe(l, categorias).id === filtro.id)
    : lancamentos;
  const [tipo, setTipo] = useState<Lancamento['tipo']>('gasto');
  const [valor, setValor] = useState('');
  const [descricao, setDescricao] = useState('');
  /** null enquanto a pessoa não toca numa categoria: aí vale a sugestão pela descrição, ou "Outros". */
  const [escolha, setEscolha] = useState<string | null>(null);
  const sugerida = escolha === null ? sugerirCategoria(descricao, lancamentos, categorias) : null;
  const categoriaId = escolha ?? sugerida ?? ID_OUTROS;
  const hoje = useHoje();
  const [data, setData] = useState(hoje);
  // Virada do dia com o app aberto: a data que ainda era "hoje" acompanha; uma data escolhida fica.
  const [hojeAnterior, setHojeAnterior] = useState(hoje);
  if (hoje !== hojeAnterior) {
    setHojeAnterior(hoje);
    if (data === hojeAnterior) setData(hoje);
  }
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState('');
  const [salvo, setSalvo] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const campoValor = useRef<HTMLInputElement>(null);
  useFocoAoRegistrar(campoValor);
  const avisoSalvo = useRef<HTMLParagraphElement>(null);
  // No celular, o aviso fica embaixo do "Salvar", atrás da pílula de navegação: rola só o que falta para ele aparecer.
  useEffect(() => {
    if (aviso) avisoSalvo.current?.scrollIntoView?.({ block: 'nearest' }); // ausente no jsdom
  }, [aviso, salvo]);
  const cabe = useCabeNaJanela(form, 24);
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
    const centavos = parseValorBRL(valor);
    if (centavos === null) {
      setErro(ERRO_VALOR);
      setAviso('');
      return;
    }
    adicionarLancamento({
      tipo,
      valor: centavos,
      data,
      descricao: descricao.trim() || (tipo === 'gasto' ? 'Gasto' : 'Entrada'),
      ...(tipo === 'gasto' && { categoriaId }),
    });
    const { id } = useGrana.getState().lancamentos.at(-1)!;
    anotarRegistro(id);
    setSalvo(id);
    setValor('');
    setDescricao('');
    setEscolha(null);
    const foraDoFiltro = filtro && (tipo === 'entrada' || categoriaId !== filtro.id);
    const nome = categorias.find((c) => c.id === categoriaId)?.nome;
    const reservado = ficaReservado({ tipo, data }, hoje);
    const onde = foraDoFiltro
        ? `${tipo === 'entrada' ? 'Entrada salva' : `Salvo em ${nome}`}. O histórico está mostrando só ${filtro.nome}.${reservado ? ` O valor fica reservado até ${dataComAno(data, hoje)}.` : ''}`
        : // Com outra data, a linha pode ficar além das que aparecem: o aviso diz em que dia ela está.
          `Lançamento salvo${data === hoje ? '' : ` em ${dataComAno(data, hoje)}`}${reservado ? '. O valor fica reservado até lá.' : ''}`;
    const numero = numeroAgora(hoje);
    setAviso(numero ? `${onde.replace(/\.$/, '')}. ${numero}` : onde);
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
          <form ref={form} onSubmit={salvar} noValidate className={`${cartaoLancamentos} flex flex-col gap-3 lg:gap-5 ${cabe ? 'lg:sticky lg:top-[24px]' : ''}`}>
            <SeletorTipo valor={tipo} onChange={setTipo} />
            <CampoValorDestaque ref={campoValor} id="valor" label="Valor" valor={valor} erro={erro} onChange={(t) => { setValor(t); setErro(null); }} />
            <Campo id="descricao" label="Descrição" value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Mercado, ônibus, bico…" />
            {tipo === 'gasto' && (
              <SeletorCategoria categorias={categorias} valor={categoriaId} sugerida={sugerida} onChange={setEscolha} />
            )}
            {/* No celular, na mesma linha: é o que deixa "Salvar" acima da pílula com a faixa de exemplo. Se não couberem, "Salvar" desce. */}
            <div className="flex flex-wrap items-center gap-3 lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-5">
              <Campo id="data" label="Data" type="date" emLinha className="max-w-full" value={data} onChange={(e) => setData(e.target.value || hoje)} />
              <button type="submit" className={`${botaoPrimario} max-lg:w-auto max-lg:flex-[1_1_5.5rem] max-lg:px-4`}>
                Salvar
              </button>
            </div>
            <p
              ref={avisoSalvo}
              role="status"
              className={`-my-2 flex min-h-5 items-start gap-1.5 text-[0.8125rem] font-semibold text-folgado-ink ${aviso ? 'opacity-100 transition-opacity duration-200' : 'opacity-0'}`}
            >
              {aviso && <CircleCheck size={16} aria-hidden="true" className="mt-0.5 shrink-0" />}
              {aviso}
            </p>
          </form>
        </div>

        <div id="historico" className="flex scroll-mt-6 flex-col gap-4 lg:col-span-7">
          {filtro ? (
            <OrcamentoCategoria
              key={filtro.id}
              categoria={filtro}
              historico={(definir) =>
                historico(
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
                  </>,
                )
              }
            />
          ) : (
            historico()
          )}
        </div>
      </div>
    </main>
  );
}

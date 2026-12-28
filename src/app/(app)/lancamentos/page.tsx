'use client';

import { Suspense, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CircleCheck } from 'lucide-react';
import { Campo } from '@/components/Campo';
import { useDesfazer } from '@/components/Desfazer';
import { ERRO_VALOR } from '@/components/CampoValor';
import { CampoValorDestaque } from '@/components/CampoValorDestaque';
import { IconeCategoria } from '@/components/IconeCategoria';
import { OrcamentoCategoria } from '@/components/OrcamentoCategoria';
import { ResumoLancamento } from '@/components/ResumoLancamento';
import { SeletorCategoria } from '@/components/SeletorCategoria';
import { SeletorTipo } from '@/components/SeletorTipo';
import { ID_OUTROS } from '@/lib/categorias/catalogo';
import { categoriaDe, ehGastoVariavel, sugerirCategoria } from '@/lib/categorias/regras';
import { botaoFantasma, botaoPrimario, cartao, cartaoLancamentos, larguraInicio, paddingInferiorMain, tituloSecao, tituloTela } from '@/components/estilos';
import { useGrana } from '@/lib/dados/store';
import { useHidratado } from '@/lib/dados/useHidratado';
import { maisRecentes } from '@/lib/dados/ordenar';
import { useHoje } from '@/lib/dados/useHoje';
import { formatarBRL, parseValorBRL } from '@/lib/dinheiro';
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
  const form = useRef<HTMLFormElement>(null);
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
    setValor('');
    setDescricao('');
    setEscolha(null);
    const foraDoFiltro = filtro && (tipo === 'entrada' || categoriaId !== filtro.id);
    const nome = categorias.find((c) => c.id === categoriaId)?.nome;
    setAviso(
      foraDoFiltro
        ? `${tipo === 'entrada' ? 'Entrada salva' : `Salvo em ${nome}`}. O histórico está mostrando só ${filtro.nome}.`
        : 'Lançamento salvo',
    );
  }

  function remover(l: Lancamento) {
    removerLancamento(l.id);
    esquecerRegistro(l.id);
    oferecerDesfazer(`"${encurtar(l.descricao)}" removido`, () => restaurarLancamento(l), 'remocao');
  }

  return (
    <main className={`${larguraInicio} pt-2 lg:pt-7 ${paddingInferiorMain}`}>
      <h1 className={`${tituloTela} mb-4 lg:mb-5 lg:text-[2rem]`}>Lançamentos</h1>
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-12">
        <div className="lg:col-span-5">
          {/* A partir de 1024px acompanha a rolagem, se couber inteiro: senão o "Salvar" ficaria fora da tela. */}
          <form ref={form} onSubmit={salvar} noValidate className={`${cartaoLancamentos} flex flex-col gap-4 lg:gap-5 ${cabe ? 'lg:sticky lg:top-[24px]' : ''}`}>
            <SeletorTipo valor={tipo} onChange={setTipo} />
            <CampoValorDestaque id="valor" label="Valor" valor={valor} erro={erro} onChange={(t) => { setValor(t); setErro(null); }} />
            <Campo id="descricao" label="Descrição" value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Mercado, ônibus, bico…" />
            {tipo === 'gasto' && (
              <SeletorCategoria categorias={categorias} valor={categoriaId} sugerida={sugerida} onChange={setEscolha} />
            )}
            <Campo id="data" label="Data" type="date" emLinha value={data} onChange={(e) => setData(e.target.value || hoje)} />
            <button type="submit" className={botaoPrimario}>
              Salvar
            </button>
            <p
              role="status"
              className={`-my-2 flex min-h-5 items-start gap-1.5 text-[0.8125rem] font-semibold text-folgado-ink ${aviso ? 'opacity-100 transition-opacity duration-200' : 'opacity-0'}`}
            >
              {aviso && <CircleCheck size={16} aria-hidden="true" className="mt-0.5 shrink-0" />}
              {aviso}
            </p>
          </form>
        </div>

        <section aria-labelledby="historico" className="flex flex-col gap-3 lg:col-span-7">
          <h2 id="historico" className={`${tituloSecao} scroll-mt-6`}>
            Histórico
          </h2>
          {filtro && (
            <OrcamentoCategoria
              categoria={filtro}
              cabecalho={(definir) => (
                <div className="flex flex-wrap items-center justify-between gap-x-3">
                  <p className="flex items-center gap-2 font-semibold">
                    <IconeCategoria categoria={filtro} tamanho="sm" />
                    <span className="[overflow-wrap:anywhere]">Gastos em {filtro.nome}, de todos os meses</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-x-6">
                    <Link href="/lancamentos" className={`${botaoFantasma} -mx-2`}>
                      Ver todos os lançamentos
                    </Link>
                    {definir}
                  </div>
                </div>
              )}
            />
          )}
          {visiveis.length === 0 ? (
            <p className="max-w-[60ch] text-texto-suave">
              {filtro
                ? `Nenhum gasto em ${filtro.nome} ainda. Quando você registrar um, ele aparece aqui.`
                : 'Nenhum lançamento ainda. Registre o primeiro gasto no formulário e ele aparece aqui.'}
            </p>
          ) : (
            <ul aria-labelledby="historico" className={`${cartao} flex flex-col divide-y divide-linha py-2`}>
              {maisRecentes(visiveis).map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-3">
                  <ResumoLancamento lancamento={l} categorias={categorias} />
                  <div className="flex shrink-0 flex-col items-end">
                    <span className={`valor font-semibold ${l.tipo === 'entrada' ? 'text-folgado-ink' : ''}`}>
                      {l.tipo === 'gasto' ? '−' : '+'}
                      {formatarBRL(l.valor)}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remover ${l.descricao}`}
                      onClick={() => remover(l)}
                      className="-mr-2 min-h-12 rounded-[10px] px-2 text-[0.8125rem] font-semibold text-texto-suave hover:text-texto"
                    >
                      Remover
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

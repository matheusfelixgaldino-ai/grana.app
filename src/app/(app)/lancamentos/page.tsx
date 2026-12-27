'use client';

import { Suspense, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Campo } from '@/components/Campo';
import { useDesfazer } from '@/components/Desfazer';
import { CampoValor, ERRO_VALOR } from '@/components/CampoValor';
import { IconeCategoria } from '@/components/IconeCategoria';
import { OrcamentoCategoria } from '@/components/OrcamentoCategoria';
import { ResumoLancamento } from '@/components/ResumoLancamento';
import { SeletorCategoria } from '@/components/SeletorCategoria';
import { ID_OUTROS } from '@/lib/categorias/catalogo';
import { categoriaDe, ehGastoVariavel, sugerirCategoria } from '@/lib/categorias/regras';
import { botaoFantasma, botaoPrimario, cartao, colunaTela, gradeTela, tituloSecao, tituloTela, paddingInferiorMain } from '@/components/estilos';
import { useGrana } from '@/lib/dados/store';
import { useHidratado } from '@/lib/dados/useHidratado';
import { maisRecentes } from '@/lib/dados/ordenar';
import { useHoje } from '@/lib/dados/useHoje';
import { formatarBRL, parseValorBRL } from '@/lib/dinheiro';
import { encurtar } from '@/lib/texto';
import type { Lancamento } from '@/lib/folego/tipos';

function Carregando() {
  return (
    <main aria-busy="true" className={`${colunaTela} ${paddingInferiorMain}`}>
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
  // O link do Início leva a #historico, mas a seção só existe depois da hidratação: rola ao montar com o filtro.
  const temFiltro = filtro !== null;
  // No desktop o histórico já está à vista, na coluna da direita: só rola se o título estiver fora da tela.
  useEffect(() => {
    const titulo = document.getElementById('historico');
    if (!temFiltro || window.location.hash !== '#historico' || !titulo) return;
    if (titulo.getBoundingClientRect().top > window.innerHeight * 0.6) titulo.scrollIntoView();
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
    oferecerDesfazer(`"${encurtar(l.descricao)}" removido`, () => restaurarLancamento(l), 'remocao');
  }

  return (
    <main className={`${gradeTela} ${paddingInferiorMain}`}>
      <div className="flex flex-col gap-8">
        <h1 className={tituloTela}>Lançamentos</h1>

        <form onSubmit={salvar} noValidate className={`${cartao} flex flex-col gap-5`}>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-[0.8125rem] font-semibold">Tipo</legend>
            <div className="grid grid-cols-2 gap-2">
              {(['gasto', 'entrada'] as const).map((t) => (
                <label
                  key={t}
                  className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full py-1 text-center leading-tight border border-linha-forte font-semibold has-[:checked]:border-acao has-[:checked]:bg-secundario-fundo has-[:checked]:text-secundario-texto has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-foco"
                >
                  <input type="radio" name="tipo" value={t} checked={tipo === t} onChange={() => setTipo(t)} className="sr-only" />
                  {t === 'gasto' ? 'Gasto' : 'Entrada'}
                </label>
              ))}
            </div>
          </fieldset>
          <CampoValor id="valor" label="Valor" valor={valor} erro={erro} onChange={(t) => { setValor(t); setErro(null); }} />
          <Campo id="descricao" label="Descrição" value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Mercado, ônibus, bico…" />
          {tipo === 'gasto' && (
            <SeletorCategoria categorias={categorias} valor={categoriaId} sugerida={sugerida} onChange={setEscolha} />
          )}
          <Campo id="data" label="Data" type="date" value={data} onChange={(e) => setData(e.target.value || hoje)} />
          <button type="submit" className={botaoPrimario}>
            Salvar
          </button>
          <p role="status" className="min-h-5 text-[0.8125rem] font-semibold text-folgado-ink">
            {aviso}
          </p>
        </form>
      </div>

      <section aria-labelledby="historico" className="mt-8 flex flex-col gap-3 lg:mt-0">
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
    </main>
  );
}

'use client';

import { Suspense, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Campo } from '@/components/Campo';
import { useDesfazer } from '@/components/Desfazer';
import { CampoValor, ERRO_VALOR } from '@/components/CampoValor';
import { IconeCategoria } from '@/components/IconeCategoria';
import { SeletorCategoria } from '@/components/SeletorCategoria';
import { ID_OUTROS } from '@/lib/categorias/catalogo';
import { categoriaDe, sugerirCategoria } from '@/lib/categorias/regras';
import { botaoFantasma, botaoPrimario, cartao, colunaTela, gradeTela, tituloSecao, tituloTela, paddingInferiorMain } from '@/components/estilos';
import { useGrana } from '@/lib/dados/store';
import { useHidratado } from '@/lib/dados/useHidratado';
import { formatarDataCurta } from '@/lib/datas';
import { maisRecentes } from '@/lib/dados/ordenar';
import { useHoje } from '@/lib/dados/useHoje';
import { formatarBRL, parseValorBRL } from '@/lib/dinheiro';
import type { Lancamento } from '@/lib/folego/tipos';
import { Plus } from 'lucide-react';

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
    ? lancamentos.filter((l) => l.tipo === 'gasto' && categoriaDe(l, categorias).id === filtro.id)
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
    setAviso('Lançamento salvo');
  }

  function remover(l: Lancamento) {
    removerLancamento(l.id);
    oferecerDesfazer(`"${l.descricao}" removido`, () => restaurarLancamento(l));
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
        <h2 id="historico" className={tituloSecao}>
          Histórico
        </h2>
        {filtro && (
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <p className="flex items-center gap-2 font-semibold">
              <IconeCategoria categoria={filtro} tamanho="sm" />
              <span className="[overflow-wrap:anywhere]">Mostrando só {filtro.nome}</span>
            </p>
            <Link href="/lancamentos" className={`${botaoFantasma} -mr-2`}>
              Ver todos os lançamentos
            </Link>
          </div>
        )}
        {visiveis.length === 0 ? (
          <p className="text-texto-suave">{filtro ? `Nenhum gasto em ${filtro.nome} ainda.` : 'Nenhum lançamento ainda.'}</p>
        ) : (
          <ul aria-labelledby="historico" className={`${cartao} flex flex-col divide-y divide-linha py-2`}>
            {maisRecentes(visiveis).map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  {l.tipo === 'gasto' ? (
                    <IconeCategoria categoria={categoriaDe(l, categorias)} tamanho="sm" />
                  ) : (
                    <span aria-hidden="true" className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-folgado-tint text-folgado-ink">
                      <Plus size={16} strokeWidth={2} aria-hidden="true" />
                    </span>
                  )}
                  <div className="flex min-w-0 flex-col">
                    <span className="font-semibold [overflow-wrap:anywhere]">{l.descricao}</span>
                    <span className="text-[0.8125rem] text-texto-suave [overflow-wrap:anywhere]">
                      <span>{l.tipo === 'gasto' ? categoriaDe(l, categorias).nome : 'Entrada'}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{formatarDataCurta(l.data)}</span>
                    </span>
                  </div>
                </div>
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

'use client';

import { useState, type FormEvent } from 'react';
import { Campo } from '@/components/Campo';
import { useDesfazer } from '@/components/Desfazer';
import { CampoValor, ERRO_VALOR } from '@/components/CampoValor';
import { botaoPrimario, cartao, tituloSecao, tituloTela } from '@/components/estilos';
import { useGrana } from '@/lib/dados/store';
import { useHidratado } from '@/lib/dados/useHidratado';
import { formatarDataCurta } from '@/lib/datas';
import { useHoje } from '@/lib/dados/useHoje';
import { formatarBRL, parseValorBRL } from '@/lib/dinheiro';
import type { Lancamento } from '@/lib/folego/tipos';

export default function Lancamentos() {
  const hidratado = useHidratado();
  if (!hidratado) {
    return (
      <main aria-busy="true" className="mx-auto w-full max-w-[480px] px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8">
        <p className="sr-only">Carregando…</p>
      </main>
    );
  }
  return <Conteudo />;
}

const ordenar = (ls: Lancamento[]) =>
  [...ls].sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm.localeCompare(a.criadoEm));

function Conteudo() {
  const { lancamentos, adicionarLancamento, removerLancamento, restaurarLancamento } = useGrana();
  const oferecerDesfazer = useDesfazer();
  const [tipo, setTipo] = useState<Lancamento['tipo']>('gasto');
  const [valor, setValor] = useState('');
  const [descricao, setDescricao] = useState('');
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
    });
    setValor('');
    setDescricao('');
    setAviso('Lançamento salvo');
  }

  function remover(l: Lancamento) {
    removerLancamento(l.id);
    oferecerDesfazer(`"${l.descricao}" removido`, () => restaurarLancamento(l));
  }

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-col gap-8 px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8">
      <h1 className={tituloTela}>Lançamentos</h1>

      <form onSubmit={salvar} noValidate className={`${cartao} flex flex-col gap-5`}>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-[0.8125rem] font-semibold">Tipo</legend>
          <div className="grid grid-cols-2 gap-2">
            {(['gasto', 'entrada'] as const).map((t) => (
              <label
                key={t}
                className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full border border-linha-forte font-semibold has-[:checked]:border-acao has-[:checked]:bg-secundario-fundo has-[:checked]:text-secundario-texto has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-foco"
              >
                <input type="radio" name="tipo" value={t} checked={tipo === t} onChange={() => setTipo(t)} className="sr-only" />
                {t === 'gasto' ? 'Gasto' : 'Entrada'}
              </label>
            ))}
          </div>
        </fieldset>
        <CampoValor id="valor" label="Valor" valor={valor} erro={erro} onChange={(t) => { setValor(t); setErro(null); }} />
        <Campo id="descricao" label="Descrição" value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Mercado, ônibus, bico…" />
        <Campo id="data" label="Data" type="date" value={data} onChange={(e) => setData(e.target.value || hoje)} />
        <button type="submit" className={botaoPrimario}>
          Salvar
        </button>
        <p role="status" className="min-h-5 text-[0.8125rem] font-semibold text-folgado-ink">
          {aviso}
        </p>
      </form>

      <section aria-labelledby="historico" className="flex flex-col gap-3">
        <h2 id="historico" className={tituloSecao}>
          Histórico
        </h2>
        {lancamentos.length === 0 ? (
          <p className="text-texto-suave">Nenhum lançamento ainda.</p>
        ) : (
          <ul aria-labelledby="historico" className={`${cartao} flex flex-col divide-y divide-linha py-2`}>
            {ordenar(lancamentos).map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-semibold">{l.descricao}</span>
                  <span className="text-[0.8125rem] text-texto-suave">{formatarDataCurta(l.data)}</span>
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

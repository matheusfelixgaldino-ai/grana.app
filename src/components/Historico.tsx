'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BotaoRemover } from '@/components/BotaoRemover';
import { FormEditarLancamento } from '@/components/FormEditarLancamento';
import { botaoFantasma, cartaoLancamentos, tituloSecao } from '@/components/estilos';
import { ResumoLancamento } from '@/components/ResumoLancamento';
import type { Categoria } from '@/lib/categorias/catalogo';
import { maisRecentes } from '@/lib/dados/ordenar';
import { useItemAberto } from '@/lib/useItemAberto';
import { agruparPorDia, primeirosDias, tituloDoDia } from '@/lib/dados/porDia';
import { useGrana, type EdicaoLancamento } from '@/lib/dados/store';
import type { FraseDeSalvo } from '@/lib/dados/fraseDeSalvo';
import { useGravacao } from '@/lib/dados/useGravacao';
import type { DataISO } from '@/lib/datas';
import { formatarBRL } from '@/lib/dinheiro';
import type { Lancamento } from '@/lib/folego/tipos';
import { useLinhaSalva } from '@/lib/movimento/inicio';

const POR_VEZ = 20;

const ITEM_REMOVIDO = 'Este lançamento não existe mais. Ele pode ter sido removido em outra aba.';

/** O histórico em cartão, agrupado por dia (DESIGN.md › Linha de lançamento). `children` fica logo abaixo do título. */
export function Historico({
  lancamentos,
  categorias,
  hoje,
  salvo,
  vazio,
  onRemover,
  onEditar,
  children,
}: {
  lancamentos: Lancamento[];
  categorias: Categoria[];
  hoje: DataISO;
  /** Id do último lançamento salvo no formulário: a linha dele chega da esquerda. */
  salvo: string | null;
  vazio: string;
  onRemover(l: Lancamento): void;
  /** Salva a edição. Com `limite` itens à mostra, se a linha não estiver entre eles, devolve a frase que diz onde ela está; `false` se o lançamento não existe mais. */
  onEditar(l: Lancamento, dados: EdicaoLancamento, limite: number): FraseDeSalvo | null | false;
  children?: ReactNode;
}) {
  const [limite, setLimite] = useState(POR_VEZ);
  const cartao = useRef<HTMLElement>(null);
  useLinhaSalva(cartao, salvo);

  /** O primeiro dos que acabaram de aparecer: recebe o foco, para a leitura continuar dali. */
  const focar = useRef<string | null>(null);
  useEffect(() => {
    if (!focar.current) return;
    cartao.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(focar.current)}"]`)?.focus();
    focar.current = null;
  }, [limite]);

  const gravados = useGrana((s) => s.lancamentos);
  /** Onde ficou a linha que saiu de vista ao ser editada; vale até a próxima ação no histórico ou os lançamentos mudarem. */
  const [nota, setNota] = useState<{ frase: FraseDeSalvo; base: Lancamento[] } | null>(null);
  const salvou = useGravacao() === 'ok';
  const titulo = useRef<HTMLHeadingElement>(null);
  /** Id da linha em edição: uma por vez. */
  const { aberto: editando, setAberto: setEditando, sumiu } = useItemAberto((id) => gravados.some((l) => l.id === id), () => titulo.current?.focus());
  /**
   * O lançamento como estava ao abrir a edição. Se outra aba mudar a data ou a categoria dele, ou trouxer muitos novos,
   * a linha em edição fica onde está: o formulário não é remontado e o texto digitado não se perde.
   */
  const [original, setOriginal] = useState<Lancamento | null>(null);
  const emEdicao = editando !== null && original?.id === editando ? original : null;
  const naLista = lancamentos.map((l) => (l.id === editando && emEdicao ? emEdicao : l));
  const todos = maisRecentes(emEdicao && !naLista.includes(emEdicao) ? [...naLista, emEdicao] : naLista);
  const primeiros = primeirosDias(todos, limite);
  const visiveis = emEdicao && !primeiros.includes(emEdicao) ? [...primeiros, emEdicao] : primeiros;

  function mostrarMais() {
    setNota(null);
    focar.current = todos[visiveis.length].id;
    setLimite(visiveis.length + POR_VEZ);
  }

  /** A linha que acabou de fechar: o foco volta para ela, no dia em que estiver, ou para o título, se ela saiu de vista. */
  const voltarPara = useRef<string | null>(null);
  useEffect(() => {
    if (editando !== null || !voltarPara.current) return;
    const linha = cartao.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(voltarPara.current)}"] [data-parte="editar"]`);
    (linha ?? titulo.current)?.focus();
    voltarPara.current = null;
  }, [editando]);
  function abrir(l: Lancamento) {
    setNota(null);
    setOriginal(l);
    setEditando(l.id);
  }
  function fechar(id: string) {
    voltarPara.current = id;
    setEditando(null);
  }

  return (
    <section ref={cartao} aria-labelledby="titulo-historico" className={`${cartaoLancamentos} flex flex-col gap-5`}>
      <div className="flex flex-col gap-1">
        <h2 id="titulo-historico" ref={titulo} tabIndex={-1} className={`${tituloSecao} focus:outline-none`}>
          Histórico
        </h2>
        <p role="status" className={`text-[0.8125rem] font-semibold empty:-mt-1 ${salvou ? 'text-folgado-ink' : 'text-apertado-ink'}`}>
          {nota?.base === gravados ? nota.frase[salvou ? 'salvo' : 'semSalvar'] : ''}
        </p>
        <p role="status" className="text-[0.8125rem] font-semibold text-texto-suave empty:-mt-1">
          {sumiu && ITEM_REMOVIDO}
        </p>
        {children}
      </div>
      {todos.length === 0 && <p className="-mt-2 max-w-[60ch] text-texto-suave">{vazio}</p>}
      {agruparPorDia(visiveis).map(({ data, itens }) => (
        <div key={data}>
          <h3 id={`historico-${data}`} className="text-[0.8125rem] leading-[1.3] font-semibold text-texto-suave">
            {tituloDoDia(data, hoje, true)}
          </h3>
          <ul aria-labelledby={`historico-${data}`} className="flex flex-col divide-y divide-linha">
            {itens.map((l) =>
              editando === l.id ? (
                <li key={l.id} data-id={l.id} className="py-4">
                  <FormEditarLancamento
                    lancamento={l}
                    categorias={categorias}
                    onSalvar={(dados) => {
                      const onde = onEditar(l, dados, limite);
                      if (onde === false) return; // o formulário fecha com o aviso (useItemAberto)
                      setNota(onde ? { frase: onde, base: useGrana.getState().lancamentos } : null);
                      fechar(l.id);
                    }}
                    onCancelar={() => fechar(l.id)}
                  />
                </li>
              ) : (
                <li key={l.id} data-parte="registro" data-id={l.id} tabIndex={-1} className="flex min-h-16 items-center gap-x-1 py-2">
                  <div className="relative flex min-h-12 min-w-0 flex-1 flex-wrap items-center gap-x-3">
                    {/* O botão cobre a linha, por baixo do texto: o nome dele é a ação, e o que está escrito segue como texto. */}
                    <button
                      type="button"
                      data-parte="editar"
                      aria-label={`Editar ${l.descricao}, ${formatarBRL(l.valor)}`}
                      aria-describedby={`detalhe-${l.id}`}
                      onClick={() => abrir(l)}
                      className="absolute inset-y-0 -right-1 -left-2 rounded-[14px] transition-colors duration-150 hover:bg-fundo"
                    />
                    {/* Com fonte muito grande, o valor desce para a linha de baixo. */}
                    <div className="pointer-events-none relative min-w-0 flex-[1_1_7.5rem]">
                      <ResumoLancamento lancamento={l} categorias={categorias} idDetalhe={`detalhe-${l.id}`} />
                    </div>
                    <span className={`valor pointer-events-none relative ml-auto font-semibold whitespace-nowrap ${l.tipo === 'entrada' ? 'text-folgado-ink' : ''}`}>
                      {l.tipo === 'gasto' ? '−' : '+'}
                      {formatarBRL(l.valor)}
                    </span>
                  </div>
                  <BotaoRemover nome={l.descricao} onRemover={() => {
                      setNota(null);
                      onRemover(l);
                    }} />
                </li>
              ),
            )}
          </ul>
        </div>
      ))}
      {visiveis.length < todos.length && (
        <button type="button" onClick={mostrarMais} className={`${botaoFantasma} -my-2 -ml-2 self-start`}>
          Mostrar mais antigos
        </button>
      )}
    </section>
  );
}

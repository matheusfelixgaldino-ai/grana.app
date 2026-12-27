'use client';

import { useEffect, useRef, useState } from 'react';
import { FormCategoria } from '@/components/FormCategoria';
import { IconeCategoria } from '@/components/IconeCategoria';
import { useDesfazer } from '@/components/Desfazer';
import { botaoFantasma, botaoSecundario, cartao, tituloSecao } from '@/components/estilos';
import { ID_OUTROS, type Categoria } from '@/lib/categorias/catalogo';
import { categoriaDe, ehGastoVariavel, nomeDeOutros } from '@/lib/categorias/regras';
import { useGrana } from '@/lib/dados/store';
import { useHoje } from '@/lib/dados/useHoje';
import { formatarBRL } from '@/lib/dinheiro';
import { referenciaMesAnterior } from '@/lib/orcamento/textos';

const gastos = (n: number) => (n === 0 ? 'Nenhum gasto' : n === 1 ? '1 gasto' : `${n} gastos`);

/** Ajustes › Categorias: lista, criar, editar e excluir (com Desfazer, sem diálogo). */
export function SecaoCategorias() {
  const { categorias, lancamentos, adicionarCategoria, editarCategoria, removerCategoria, restaurarCategoria } = useGrana();
  const oferecerDesfazer = useDesfazer();
  const hoje = useHoje();
  const dica = (c: Categoria) => referenciaMesAnterior(lancamentos, categorias, c, hoje);
  /** Id em edição, 'nova' para criar, ou null. */
  const [aberto, setAberto] = useState<string | null>(null);
  const botoes = useRef(new Map<string, HTMLButtonElement | null>());

  const contagem = new Map<string, number>();
  for (const l of lancamentos) {
    if (!ehGastoVariavel(l)) continue;
    const id = categoriaDe(l, categorias).id;
    contagem.set(id, (contagem.get(id) ?? 0) + 1);
  }

  const focoPendente = useRef<string | null>(null);
  useEffect(() => {
    if (aberto !== null || !focoPendente.current) return;
    botoes.current.get(focoPendente.current)?.focus();
    focoPendente.current = null;
  }, [aberto]);

  /** Fecha o formulário e devolve o foco a quem o abriu, depois que o botão volta à tela. */
  function fechar(focarEm: string) {
    focoPendente.current = focarEm;
    setAberto(null);
  }

  function excluir(id: string) {
    const posicao = categorias.findIndex((c) => c.id === id);
    const categoria = categorias[posicao];
    const n = contagem.get(id) ?? 0;
    removerCategoria(id);
    // O formulário some com o botão focado: o foco vai para o "Editar" vizinho, para a pessoa não perder o lugar.
    // Pelo teclado, o aviso (DesfazerProvider, efeito do pai) puxa o foco para "Desfazer" logo em seguida.
    fechar((categorias[posicao + 1] ?? categorias[posicao - 1]).id);
    const outros = nomeDeOutros(categorias);
    const resto = n === 0 ? '' : n === 1 ? ` 1 gasto foi para ${outros}.` : ` ${n} gastos foram para ${outros}.`;
    oferecerDesfazer(`${categoria.nome} excluída.${resto}`, () => restaurarCategoria(categoria, posicao), 'remocao');
  }

  return (
    <section aria-labelledby="secao-categorias" className="flex flex-col gap-3">
      <h2 id="secao-categorias" className={tituloSecao}>
        Categorias
      </h2>
      <p className="max-w-[60ch] text-texto-suave">
        Com elas, o Início mostra onde o dinheiro mais foi. Gasto sem categoria conta como {nomeDeOutros(categorias)}.
      </p>
      <ul className={`${cartao} flex flex-col divide-y divide-linha py-2`}>
        {categorias.map((c) =>
          aberto === c.id ? (
            <li key={c.id}>
              <FormCategoria
                categoria={c}
                categorias={categorias}
                podeExcluir={c.id !== ID_OUTROS}
                dicaOrcamento={dica(c)}
                onSalvar={(dados) => {
                  editarCategoria(c.id, dados);
                  fechar(c.id);
                  // Apagar o campo tira o orçamento: o mesmo aviso, com Desfazer, de "Tirar orçamento" no detalhe.
                  const anterior = c.orcamento;
                  if (anterior && !dados.orcamento) {
                    oferecerDesfazer(`${dados.nome ?? c.nome} ficou sem orçamento.`, () => editarCategoria(c.id, { orcamento: anterior }));
                  }
                }}
                onCancelar={() => fechar(c.id)}
                onExcluir={() => excluir(c.id)}
              />
            </li>
          ) : (
            <li key={c.id} className="flex items-center gap-3 py-3">
              <IconeCategoria categoria={c} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-semibold [overflow-wrap:anywhere]">{c.nome}</span>
                <span className="text-[0.8125rem] text-texto-suave">
                  {gastos(contagem.get(c.id) ?? 0)}
                  {c.orcamento && ` · ${formatarBRL(c.orcamento)} por mês`}
                </span>
              </span>
              <button
                type="button"
                ref={(b) => {
                  botoes.current.set(c.id, b);
                }}
                aria-label={`Editar ${c.nome}`}
                onClick={() => setAberto(c.id)}
                className={`${botaoFantasma} -mr-2 text-[0.8125rem]`}
              >
                Editar
              </button>
            </li>
          ),
        )}
      </ul>
      {aberto === 'nova' ? (
        <div className={cartao}>
          <FormCategoria
            categorias={categorias}
            podeExcluir={false}
            onSalvar={(dados) => {
              adicionarCategoria(dados);
              fechar('nova');
            }}
            onCancelar={() => fechar('nova')}
          />
        </div>
      ) : (
        <button
          type="button"
          ref={(b) => {
            botoes.current.set('nova', b);
          }}
          onClick={() => setAberto('nova')}
          className={botaoSecundario}
        >
          Nova categoria
        </button>
      )}
    </section>
  );
}

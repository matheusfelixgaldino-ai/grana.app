'use client';

import { useEffect, useRef } from 'react';
import { CartaoSecao } from '@/components/CartaoSecao';
import { ItemSumiu } from '@/components/ItemSumiu';
import { FormCategoria } from '@/components/FormCategoria';
import { IconeCategoria } from '@/components/IconeCategoria';
import { useDesfazer } from '@/components/Desfazer';
import { botaoFantasma, botaoSecundario, formNovo, listaSecao } from '@/components/estilos';
import { ID_OUTROS, type Categoria } from '@/lib/categorias/catalogo';
import { categoriaDe, ehGastoVariavel, nomeDeOutros } from '@/lib/categorias/regras';
import { useGrana } from '@/lib/dados/store';
import { useItemAberto } from '@/lib/useItemAberto';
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
  const existe = (id: string) => useGrana.getState().categorias.some((x) => x.id === id);
  const botoes = useRef(new Map<string, HTMLButtonElement | null>());
  const { aberto, setAberto, sumiu } = useItemAberto(existe, () => botoes.current.get('nova')?.focus());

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
    <CartaoSecao
      id="secao-categorias"
      titulo="Categorias"
      apoio={<>Com elas, o Início mostra onde o dinheiro mais foi. Gasto sem categoria conta como {nomeDeOutros(categorias)}.</>}
    >
      <ItemSumiu texto={sumiu && 'Esta categoria não existe mais. Ela pode ter sido excluída em outra aba.'} />
      <ul className={listaSecao}>
        {categorias.map((c) =>
          aberto === c.id ? (
            <li key={c.id} className="py-4">
              <FormCategoria
                categoria={c}
                categorias={categorias}
                podeExcluir={c.id !== ID_OUTROS}
                dicaOrcamento={dica(c)}
                onSalvar={(dados) => {
                  editarCategoria(c.id, dados);
                  // Excluída em outra aba um instante antes: o formulário fecha com o aviso.
                  if (!existe(c.id)) return;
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
            <li key={c.id} className="flex min-h-16 items-center gap-3 py-2">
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
        <div className={formNovo}>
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
    </CartaoSecao>
  );
}

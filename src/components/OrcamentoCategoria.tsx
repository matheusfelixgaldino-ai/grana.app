'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { CampoValor, ERRO_VALOR } from '@/components/CampoValor';
import { useDesfazer } from '@/components/Desfazer';
import { BarraOrcamento } from '@/components/BarraOrcamento';
import { FraseOrcamento } from '@/components/FraseOrcamento';
import { botaoFantasma, botaoSecundario, cartaoLancamentos, tituloSecao } from '@/components/estilos';
import type { Categoria } from '@/lib/categorias/catalogo';
import { useGrana } from '@/lib/dados/store';
import { useHoje } from '@/lib/dados/useHoje';
import { nomeDoMes } from '@/lib/datas';
import { formatarBRL, parseValorBRL } from '@/lib/dinheiro';
import { calcularFolego } from '@/lib/folego/calculo';
import { gastoNoMes, resumirOrcamento } from '@/lib/orcamento/calculo';
import { fraseDetalhe, referenciaMesAnterior } from '@/lib/orcamento/textos';

const emReais = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * Orçamento no detalhe da categoria (spec da Fase 4, opção A): é aqui que ele se vê, se cria e se muda.
 * Sem orçamento, só um botão fantasma, ao lado de "Ver todos os lançamentos": quem não usa não vê nada novo.
 * `historico` recebe esse botão (ou null) e desenha o cartão do histórico, que vem logo abaixo do cartão do orçamento.
 */
export function OrcamentoCategoria({ categoria, historico }: { categoria: Categoria; historico: (definir: ReactNode) => ReactNode }) {
  const { lancamentos, categorias, contas, metas, ajuste, definirOrcamento } = useGrana();
  const oferecerDesfazer = useDesfazer();
  const hoje = useHoje();
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const abrir = useRef<HTMLButtonElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  /** Devolve o foco ao botão que abre o campo, depois que ele volta à tela. */
  const focarAoFechar = useRef(false);

  const orcamento = categoria.orcamento;
  const titulo = `${categoria.nome} em ${nomeDoMes(hoje)}`;
  const idTitulo = `orcamento-${categoria.id}`;

  function abrirCampo() {
    setTexto(orcamento ? emReais(orcamento) : '');
    setErro(null);
    setEditando(true);
  }
  function fechar() {
    focarAoFechar.current = true;
    setEditando(false);
  }
  function salvar(e: FormEvent) {
    e.preventDefault();
    const centavos = parseValorBRL(texto);
    if (centavos === null || centavos <= 0) {
      setErro(ERRO_VALOR);
      campo.current?.focus();
      return;
    }
    definirOrcamento(categoria.id, centavos);
    fechar();
  }
  function tirar() {
    const anterior = orcamento!;
    definirOrcamento(categoria.id, null);
    fechar();
    oferecerDesfazer(`${categoria.nome} ficou sem orçamento.`, () => definirOrcamento(categoria.id, anterior));
  }
  // Abrir leva o foco ao campo; fechar (salvar, cancelar, tirar) devolve ao botão que abre, que trocou de lugar.
  useEffect(() => {
    if (editando) campo.current?.focus();
    else if (focarAoFechar.current) {
      focarAoFechar.current = false;
      abrir.current?.focus();
    }
  }, [editando]);

  const definir = !orcamento && !editando && (
    <button ref={abrir} type="button" onClick={abrirCampo} className={`${botaoFantasma} -mx-2`}>
      Definir orçamento
    </button>
  );

  let corpo = null;
  if (orcamento && !editando) {
    const gasto = gastoNoMes(lancamentos, categorias, categoria.id, hoje);
    const r = resumirOrcamento(orcamento, gasto, hoje);
    const disponivel = ajuste ? calcularFolego({ ajuste, contas, metas, lancamentos, hoje }).disponivel : Number.MAX_SAFE_INTEGER;
    corpo = (
      <>
        {/* "de R$ 200,00" fica junto: com fonte grande, quebra antes do "de", nunca depois. */}
        <p className="valor font-semibold">
          {formatarBRL(gasto)} <span className="whitespace-nowrap">de {formatarBRL(orcamento)}</span>
        </p>
        <BarraOrcamento resumo={r} rotulo={`Orçamento de ${categoria.nome}`} hoje={hoje} />
        <p className="max-w-[60ch]">
          <FraseOrcamento estado={r.estado}>{fraseDetalhe(r, disponivel)}</FraseOrcamento>
        </p>
        <div>
          <button ref={abrir} type="button" onClick={abrirCampo} className={`${botaoFantasma} -mx-2`}>
            Mudar orçamento
          </button>
        </div>
      </>
    );
  } else if (editando) {
    corpo = (
      <form onSubmit={salvar} noValidate className="flex flex-col gap-4">
        <CampoValor
          id={`orcamento-valor-${categoria.id}`}
          label="Orçamento por mês"
          valor={texto}
          erro={erro}
          dica={referenciaMesAnterior(lancamentos, categorias, categoria, hoje)}
          ref={campo}
          onChange={(t) => {
            setTexto(t);
            setErro(null);
          }}
        />
        <button type="submit" className={botaoSecundario}>
          Salvar orçamento
        </button>
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <button type="button" onClick={fechar} className={`${botaoFantasma} -mx-2`}>
            Cancelar
          </button>
          {orcamento && (
            <button type="button" onClick={tirar} className={`${botaoFantasma} -mx-2`}>
              Tirar orçamento
            </button>
          )}
        </div>
      </form>
    );
  }

  return (
    <>
      {/* O histórico fica sempre na mesma posição: abrir o campo não o remonta. */}
      {corpo && (
        <section aria-labelledby={idTitulo} className={`${cartaoLancamentos} flex flex-col gap-3`}>
          <h2 id={idTitulo} className={`${tituloSecao} [overflow-wrap:anywhere]`}>
            {titulo}
          </h2>
          {corpo}
        </section>
      )}
      {historico(definir || null)}
    </>
  );
}

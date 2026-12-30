'use client';

import type { ReactNode, Ref } from 'react';
import { Campo } from '@/components/Campo';
import { CampoValor } from '@/components/CampoValor';
import { CampoValorDestaque } from '@/components/CampoValorDestaque';
import { SeletorCategoria } from '@/components/SeletorCategoria';
import { SeletorTipo } from '@/components/SeletorTipo';
import { ID_OUTROS, type Categoria } from '@/lib/categorias/catalogo';
import { sugerirCategoria } from '@/lib/categorias/regras';
import type { DataISO } from '@/lib/datas';
import type { Lancamento } from '@/lib/folego/tipos';

/** O que está nos campos; o valor é o texto digitado. */
export interface ValoresLancamento {
  tipo: Lancamento['tipo'];
  valor: string;
  descricao: string;
  /** null enquanto a pessoa não toca numa categoria: aí vale a sugestão pela descrição, ou "Outros". */
  escolha: string | null;
  data: DataISO;
}

export function categoriaDosCampos({ escolha: tocada, descricao }: ValoresLancamento, lancamentos: Lancamento[], categorias: Categoria[]) {
  // A escolhida pode ter sido excluída em outra aba.
  const escolha = tocada === null || categorias.some((c) => c.id === tocada) ? tocada : ID_OUTROS;
  const sugerida = escolha === null ? sugerirCategoria(descricao, lancamentos, categorias) : null;
  return { sugerida, categoriaId: escolha ?? sugerida ?? ID_OUTROS };
}

export const ERRO_ANO = 'Confira o ano da data';

export const nomeDoTipo = (tipo: Lancamento['tipo']) => (tipo === 'gasto' ? 'Gasto' : 'Entrada');

/** Descrição vazia vira o nome do tipo. */
export const descricaoDosCampos = ({ descricao, tipo }: ValoresLancamento) => descricao.trim() || nomeDoTipo(tipo);

interface Props {
  valores: ValoresLancamento;
  onMudar(dados: Partial<ValoresLancamento>): void;
  categorias: Categoria[];
  categoriaId: string;
  sugerida: string | null;
  erros: { valor?: string | null; data?: string | null };
  refValor: Ref<HTMLInputElement>;
  refData: Ref<HTMLInputElement>;
  /** Na edição: ids próprios e o valor num campo comum (o número em destaque é um só por tela). */
  edicao?: {
    /** Pagamento de conta fixa e valor guardado para meta: só valor e data. */
    soValorEData: boolean;
    limites?: { min?: DataISO; max: DataISO };
  };
  /** Se o campo de data for esvaziado. */
  dataPadrao: DataISO;
  /** Botão que divide a linha com a Data abaixo de 1024px. */
  acao?: ReactNode;
}

/** Os campos de um lançamento, no registro e na edição. */
export function CamposLancamento({ valores, onMudar, categorias, categoriaId, sugerida, erros, refValor, refData, edicao, dataPadrao, acao }: Props) {
  const id = (campo: string) => (edicao ? `editar-${campo}` : campo);
  const completo = !edicao?.soValorEData;
  const CampoDoValor = edicao ? CampoValor : CampoValorDestaque;
  const data = (
    <Campo
      ref={refData}
      id={id('data')}
      label="Data"
      type="date"
      emLinha
      className="max-w-full"
      erro={erros.data}
      {...edicao?.limites}
      value={valores.data}
      onChange={(e) => onMudar({ data: e.target.value || dataPadrao })}
    />
  );
  return (
    <>
      {completo && <SeletorTipo valor={valores.tipo} onChange={(tipo) => onMudar({ tipo })} />}
      <CampoDoValor ref={refValor} id={id('valor')} label="Valor" valor={valores.valor} erro={erros.valor} onChange={(valor) => onMudar({ valor })} />
      {completo && (
        <Campo id={id('descricao')} label="Descrição" value={valores.descricao} onChange={(e) => onMudar({ descricao: e.target.value })} placeholder="Mercado, ônibus, bico…" />
      )}
      {completo && valores.tipo === 'gasto' && (
        <SeletorCategoria categorias={categorias} valor={categoriaId} sugerida={sugerida} onChange={(escolha) => onMudar({ escolha })} />
      )}
      {acao ? (
        // No celular, na mesma linha: é o que deixa "Salvar" acima da pílula com a faixa de exemplo. Se não couberem, "Salvar" desce.
        <div className="flex flex-wrap items-center gap-3 lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-5">
          {data}
          {acao}
        </div>
      ) : (
        data
      )}
    </>
  );
}

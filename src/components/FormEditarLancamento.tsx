'use client';

import { useRef, useState, type FormEvent } from 'react';
import { AcoesEdicao } from '@/components/AcoesForm';
import { CamposLancamento, ERRO_ANO, categoriaDosCampos, descricaoDosCampos, nomeDoTipo, type ValoresLancamento } from '@/components/CamposLancamento';
import { ERRO_VALOR } from '@/components/CampoValor';
import { ResumoLancamento } from '@/components/ResumoLancamento';
import { ID_OUTROS, type Categoria } from '@/lib/categorias/catalogo';
import { categoriaDe } from '@/lib/categorias/regras';
import type { EdicaoLancamento } from '@/lib/dados/store';
import { useHoje } from '@/lib/dados/useHoje';
import { dataAceita, formatarDataCurta, mesDe, nomeDoMes, ultimoDiaDoMes } from '@/lib/datas';
import { emReais, parseValorBRL } from '@/lib/dinheiro';
import type { Lancamento } from '@/lib/folego/tipos';
import { useAbrirNoLugar } from '@/lib/movimento/inicio';

interface Props {
  lancamento: Lancamento;
  categorias: Categoria[];
  onSalvar(dados: EdicaoLancamento): void;
  onCancelar(): void;
}

/** Edita um lançamento no lugar da linha do histórico, com os campos do registro (DESIGN.md › Formulário no lugar). */
export function FormEditarLancamento({ lancamento: l, categorias, onSalvar, onCancelar }: Props) {
  const soValorEData = Boolean(l.contaFixaId || l.metaId);
  // Na edição não há sugestão: a categoria começa na que a linha mostra ou, vindo de entrada, em "Outros".
  const inicial = l.tipo === 'gasto' ? categoriaDe(l, categorias).id : ID_OUTROS;
  const [valores, setValores] = useState<ValoresLancamento>({ tipo: l.tipo, valor: emReais(l.valor), descricao: l.descricao, escolha: inicial, data: l.data });
  const [erros, setErros] = useState<{ valor?: string; data?: string }>({});
  const form = useRef<HTMLFormElement>(null);
  const campoValor = useRef<HTMLInputElement>(null);
  const campoData = useRef<HTMLInputElement>(null);
  useAbrirNoLugar(form, campoValor);
  const hoje = useHoje();
  const { categoriaId } = categoriaDosCampos(valores, [], categorias);
  // O guardado conta para a meta no mês da data dele: em outro mês, a meta voltaria a ficar pendente.
  // O pagamento vai até o fim do mês de hoje: depois disso, a conta ficaria quitada sem o dinheiro sair deste mês.
  // Uma data inválida que já estava salva não tem mês a respeitar: qualquer data aceita corrige.
  const limites = l.metaId && dataAceita(l.data)
    ? { min: `${mesDe(l.data)}-01`, max: ultimoDiaDoMes(l.data), erro: `Escolha um dia de ${nomeDoMes(l.data)}: esse valor conta para a meta nesse mês` }
    : l.contaFixaId
      ? { min: undefined, max: ultimoDiaDoMes(hoje), erro: `Escolha uma data até ${formatarDataCurta(ultimoDiaDoMes(hoje))}: a conta já está marcada como paga` }
      : undefined;

  function salvar(e: FormEvent) {
    e.preventDefault();
    const centavos = parseValorBRL(valores.valor);
    const novos = {
      valor: centavos === null ? ERRO_VALOR : undefined,
      data: !dataAceita(valores.data) ? ERRO_ANO : limites && ((limites.min && valores.data < limites.min) || valores.data > limites.max) ? limites.erro : undefined,
    };
    setErros(novos);
    if (novos.valor) return campoValor.current?.focus();
    if (novos.data) return campoData.current?.focus();
    onSalvar({
      valor: centavos!,
      data: valores.data,
      ...(!soValorEData && {
        tipo: valores.tipo,
        descricao: descricaoDosCampos(valores),
        // Sem mudança, fica o que estava gravado: a categoria pode ter sido excluída e ainda voltar pelo Desfazer.
        ...(valores.tipo === 'gasto' && (l.tipo !== 'gasto' || categoriaId !== inicial) && { categoriaId }),
      }),
    });
  }

  return (
    <form
      ref={form}
      onSubmit={salvar}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onCancelar();
      }}
      noValidate
      aria-label={`Editar ${l.descricao}`}
      className="flex flex-col gap-4 lg:gap-5"
    >
      {soValorEData && <ResumoLancamento lancamento={l} categorias={categorias} />}
      <CamposLancamento
        valores={valores}
        onMudar={(dados) => {
          setValores((v) => ({
            ...v,
            // Salvo sem descrição, o nome é o do tipo, e acompanha a troca: um gasto não fica chamado "Entrada".
            ...(dados.tipo && v.descricao === nomeDoTipo(v.tipo) && { descricao: nomeDoTipo(dados.tipo) }),
            ...dados,
          }));
          setErros((x) => ({ ...x, ...('valor' in dados && { valor: undefined }), ...('data' in dados && { data: undefined }) }));
        }}
        categorias={categorias}
        categoriaId={categoriaId}
        sugerida={null}
        erros={erros}
        refValor={campoValor}
        refData={campoData}
        edicao={{ soValorEData, limites: limites && { min: limites.min, max: limites.max } }}
        dataPadrao={l.data}
      />
      <AcoesEdicao salvar="Salvar alterações" onCancelar={onCancelar} />
    </form>
  );
}

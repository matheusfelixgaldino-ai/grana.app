'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Campo } from '@/components/Campo';
import { CampoValor, ERRO_VALOR } from '@/components/CampoValor';
import { parseValorBRL } from '@/lib/dinheiro';
import { IconeCategoria } from '@/components/IconeCategoria';
import { botaoFantasma, botaoPrimario } from '@/components/estilos';
import { ICONES, TONS, type Categoria, type ChaveCor, type ChaveIcone } from '@/lib/categorias/catalogo';
import { classesTom } from '@/lib/categorias/tons';
import { validarNome } from '@/lib/categorias/regras';
import { useSurgir } from '@/lib/movimento/inicio';

/** Opção de rádio com anel de foco e marcação que não depende só da cor (borda dupla). */
const opcao =
  'cursor-pointer border border-linha-forte transition-colors duration-150 motion-reduce:transition-none hover:border-acao has-[:checked]:border-acao has-[:checked]:bg-secundario-fundo has-[:checked]:shadow-[inset_0_0_0_1px_var(--acao)] has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-foco';

interface Props {
  /** Categoria em edição; sem ela, o formulário cria uma nova. */
  categoria?: Categoria;
  categorias: Categoria[];
  podeExcluir: boolean;
  /** Referência para quem não sabe quanto pôr: o gasto do mês anterior, em frase. */
  dicaOrcamento?: string;
  onSalvar(dados: Omit<Categoria, 'id'>): void;
  onCancelar(): void;
  onExcluir?(): void;
}

/** Criar ou editar categoria, dentro da própria seção de Ajustes (sem diálogo). */
export function FormCategoria({ categoria, categorias, podeExcluir, dicaOrcamento, onSalvar, onCancelar, onExcluir }: Props) {
  const id = useId();
  const [nome, setNome] = useState(categoria?.nome ?? '');
  const [icone, setIcone] = useState<ChaveIcone>(categoria?.icone ?? 'etiqueta');
  const [cor, setCor] = useState<ChaveCor>(categoria?.cor ?? 'ardosia');
  const [erro, setErro] = useState<string | null>(null);
  const [orcamento, setOrcamento] = useState(
    categoria?.orcamento ? (categoria.orcamento / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '',
  );
  const [erroOrcamento, setErroOrcamento] = useState<string | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  const campoOrcamento = useRef<HTMLInputElement>(null);

  const form = useRef<HTMLFormElement>(null);
  useSurgir(form);
  useEffect(() => campo.current?.focus(), []);

  function salvar(e: FormEvent) {
    e.preventDefault();
    const problema = validarNome(nome, categorias, categoria?.id);
    if (problema) {
      setErro(problema);
      campo.current?.focus();
      return;
    }
    // Vazio é "sem orçamento"; só um valor digitado e inválido impede salvar.
    const centavos = orcamento.trim() ? parseValorBRL(orcamento) : undefined;
    if (centavos === null) {
      setErroOrcamento(ERRO_VALOR);
      campoOrcamento.current?.focus();
      return;
    }
    onSalvar({ nome: nome.trim(), icone, cor, orcamento: centavos });
  }

  const previa: Categoria = { id: 'previa', nome: nome.trim() || 'Nova categoria', icone, cor };

  return (
    <form ref={form} onSubmit={salvar} noValidate aria-label={categoria ? `Editar ${categoria.nome}` : 'Nova categoria'} className="flex flex-col gap-5">
      <p className="flex items-center gap-3 font-semibold" aria-hidden="true">
        <IconeCategoria categoria={previa} quadrado />
        <span className="min-w-0 [overflow-wrap:anywhere]">{previa.nome}</span>
      </p>

      <Campo
        ref={campo}
        id={`${id}-nome`}
        label="Nome"
        value={nome}
        erro={erro}
        autoComplete="off"
        onChange={(e) => {
          setNome(e.target.value);
          setErro(null);
        }}
      />

      <CampoValor
        ref={campoOrcamento}
        id={`${id}-orcamento`}
        label="Orçamento por mês (opcional)"
        valor={orcamento}
        erro={erroOrcamento}
        dica={dicaOrcamento}
        onChange={(texto) => {
          setOrcamento(texto);
          setErroOrcamento(null);
        }}
      />

      <div role="radiogroup" aria-labelledby={`${id}-icone`} className="flex flex-col gap-2">
        <span id={`${id}-icone`} className="text-[0.8125rem] font-semibold leading-[1.3]">
          Ícone
        </span>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2">
          {(Object.entries(ICONES) as [ChaveIcone, (typeof ICONES)[ChaveIcone]][]).map(([chave, { Icone, nome: rotulo }]) => (
            <label key={chave} title={rotulo} className={`${opcao} flex size-11 items-center justify-center rounded-[14px] text-texto`}>
              <input type="radio" name={`${id}-icone`} value={chave} checked={icone === chave} onChange={() => setIcone(chave)} className="sr-only" />
              <Icone size={20} strokeWidth={2} aria-hidden="true" />
              <span className="sr-only">{rotulo}</span>
            </label>
          ))}
        </div>
      </div>

      <div role="radiogroup" aria-labelledby={`${id}-cor`} className="flex flex-col gap-2">
        <span id={`${id}-cor`} className="text-[0.8125rem] font-semibold leading-[1.3]">
          Cor
        </span>
        <div className="flex flex-wrap gap-2">
          {(Object.entries(TONS) as [ChaveCor, (typeof TONS)[ChaveCor]][]).map(([chave, { nome: rotulo }]) => (
            <label key={chave} className={`${opcao} inline-flex min-h-11 items-center gap-2 rounded-full py-1 pl-1.5 pr-3.5 font-semibold`}>
              <input type="radio" name={`${id}-cor`} value={chave} checked={cor === chave} onChange={() => setCor(chave)} className="sr-only" />
              <span aria-hidden="true" className={`size-7 rounded-full ${classesTom(chave)} flex items-center justify-center`}>
                <span className="size-3 rounded-full bg-current" />
              </span>
              {rotulo}
            </label>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <button type="submit" className={botaoPrimario}>
          Salvar categoria
        </button>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={onCancelar} className={`${botaoFantasma} -ml-2`}>
            Cancelar
          </button>
          {podeExcluir && onExcluir && (
            <button type="button" onClick={onExcluir} className={"-mr-2 min-h-12 rounded-[10px] px-2 font-semibold text-texto-suave underline-offset-4 hover:text-texto hover:underline"}>
              Excluir categoria
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

import { botaoFantasma, botaoPrimario } from '@/components/estilos';

/** Salvar e "Cancelar" lado a lado, no formulário de um item novo de Ajustes. Com fonte muito grande, "Cancelar" desce. */
export function AcoesNovo({ salvar, onCancelar }: { salvar: string; onCancelar(): void }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <button type="submit" className={`${botaoPrimario} flex-[1_1_10rem]`}>
        {salvar}
      </button>
      <button type="button" onClick={onCancelar} className={`${botaoFantasma} -mr-2`}>
        Cancelar
      </button>
    </div>
  );
}

/** Ao editar: salvar na largura toda e, embaixo, "Cancelar" e "Excluir" (se der para excluir). */
export function AcoesEdicao({ salvar, onCancelar, excluir, onExcluir }: { salvar: string; onCancelar(): void; excluir?: string; onExcluir?(): void }) {
  return (
    <div className="flex flex-col gap-2">
      <button type="submit" className={botaoPrimario}>
        {salvar}
      </button>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={onCancelar} className={`${botaoFantasma} -ml-2`}>
          Cancelar
        </button>
        {onExcluir && (
          <button
            type="button"
            onClick={onExcluir}
            className="-mr-2 min-h-12 rounded-[10px] px-2 font-semibold text-texto-suave underline-offset-4 hover:text-texto hover:underline"
          >
            {excluir}
          </button>
        )}
      </div>
    </div>
  );
}

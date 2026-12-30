'use client';

import { useEffect, useId, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { CircleAlert, FileUp } from 'lucide-react';
import { botaoFantasma, botaoPrimario, botaoSecundario } from '@/components/estilos';
import { diaDaCopia, lerArquivoDeCopia, resumoDosDados, type Copia } from '@/lib/dados/copia';

type Estado = { fase: 'parado' } | { fase: 'recusado'; motivo: string } | { fase: 'revisando'; copia: Copia };

/**
 * Escolher o arquivo, conferir e confirmar (DESIGN.md › Cópia de segurança). Nada muda antes de "Restaurar esta cópia".
 * `children`: o botão ao lado de "Restaurar cópia", que sai de cena durante a revisão.
 */
export function RestaurarCopia({ titulo: Titulo = 'h3', aqui, baixarAtual, onEscolher, onRestaurar, children }: {
  /** Nível do título da confirmação, abaixo do título de quem usa. */
  titulo?: 'h2' | 'h3';
  /** O que existe no aparelho, para comparar com a cópia. */
  aqui: string[];
  /** Botão que guarda o que está aqui antes de trocar; null quando não há o que guardar. */
  baixarAtual: ReactNode;
  /** A pessoa escolheu outro arquivo: o que a seção dizia antes não vale mais. */
  onEscolher?(): void;
  /** Troca os dados. Devolve o motivo se não deu, e a revisão continua aberta. */
  onRestaurar(copia: Copia): string | void;
  children?: ReactNode;
}) {
  const [estado, setEstado] = useState<Estado>({ fase: 'parado' });
  const [erro, setErro] = useState<string | null>(null);
  const idArquivo = useId();
  const arquivo = useRef<HTMLInputElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const voltar = useRef(false);

  useEffect(() => {
    if (estado.fase === 'revisando') titulo.current?.focus();
    else if (voltar.current) arquivo.current?.focus();
    voltar.current = false;
  }, [estado.fase]);

  async function escolher(e: ChangeEvent<HTMLInputElement>) {
    const escolhido = e.target.files?.[0];
    e.target.value = '';
    if (!escolhido) return;
    onEscolher?.();
    setErro(null);
    setEstado({ fase: 'parado' });
    const lida = await lerArquivoDeCopia(escolhido);
    setEstado(lida.ok ? { fase: 'revisando', copia: lida } : { fase: 'recusado', motivo: lida.motivo });
  }
  function fechar() {
    voltar.current = true;
    setErro(null);
    setEstado({ fase: 'parado' });
  }
  function confirmar(copia: Copia) {
    const motivo = onRestaurar(copia);
    if (motivo) setErro(motivo);
    else fechar();
  }

  return (
    <div className="flex flex-col gap-4">
      {estado.fase === 'revisando' ? (
        <div className="flex flex-col gap-4">
          <Titulo ref={titulo} tabIndex={-1} className="font-semibold outline-none">
            Restaurar a cópia de {diaDaCopia(estado.copia.criadaEm)}?
          </Titulo>
          <div className="flex flex-wrap gap-3">
            <Lado titulo="Na cópia" linhas={resumoDosDados(estado.copia.dados)} />
            <Lado titulo="Aqui, hoje" linhas={aqui} />
          </div>
          <p>A cópia substitui tudo o que está aqui, sem juntar.</p>
          <div className="flex flex-col gap-3">
            {baixarAtual}
            <button type="button" onClick={() => confirmar(estado.copia)} className={botaoPrimario}>
              Restaurar esta cópia
            </button>
            <button type="button" onClick={fechar} className={`${botaoFantasma} self-center`}>
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <div className={`grid grid-cols-1 gap-3 ${children ? 'lg:grid-cols-2' : ''}`}>
          {children}
          <div>
            <input ref={arquivo} id={idArquivo} type="file" accept=".json,application/json" onChange={escolher} className="peer sr-only" />
            <label
              htmlFor={idArquivo}
              className={`${botaoSecundario} cursor-pointer gap-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--foco)]`}
            >
              <FileUp size={20} aria-hidden="true" />
              Restaurar cópia
            </label>
          </div>
        </div>
      )}
      {/* Sempre na página, para o motivo ser anunciado. */}
      <div role="alert" className="empty:-mt-4">
        {(estado.fase === 'recusado' || erro) && (
          <p className="flex items-start gap-2 font-semibold text-apertado-ink">
            <CircleAlert size={18} aria-hidden="true" className="mt-[3px] shrink-0" />
            <span className="min-w-0">{erro ?? (estado.fase === 'recusado' && `${estado.motivo} Nada mudou aqui.`)}</span>
          </p>
        )}
      </div>
    </div>
  );
}

function Lado({ titulo, linhas }: { titulo: string; linhas: string[] }) {
  const id = useId();
  return (
    <div className="min-w-0 flex-[1_1_8.5rem] rounded-[14px] bg-fundo p-4">
      <p id={id} className="text-[0.8125rem] font-semibold text-texto-suave">
        {titulo}
      </p>
      <ul aria-labelledby={id} className="valor mt-1 flex flex-col gap-0.5 [overflow-wrap:anywhere]">
        {linhas.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </div>
  );
}

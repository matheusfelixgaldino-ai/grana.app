import { valorFalado } from '@/lib/dinheiro';
import type { ResumoFolego } from '@/lib/folego/tipos';

function partes(centavos: number) {
  const abs = Math.abs(centavos);
  return {
    inteiro: Math.floor(abs / 100).toLocaleString('pt-BR'),
    cent: String(abs % 100).padStart(2, '0'),
  };
}

/** O número herói: R$ por dia, ou o total que falta quando as contas passam do saldo (DESIGN.md › Número do dia). */
export function NumeroDoDia({ resumo: r }: { resumo: ResumoFolego }) {
  const positivo = r.disponivel > 0;
  const centavos = positivo ? r.reaisPorDia : r.disponivel;
  const { inteiro, cent } = partes(centavos);

  let rotulo: string;
  let frase: string;
  if (positivo) {
    rotulo = 'Você pode gastar hoje';
    frase = `Você pode gastar hoje ${valorFalado(centavos)} por dia`;
  } else if (r.disponivel === 0) {
    rotulo = 'Seu dinheiro do mês acabou';
    frase = rotulo;
  } else {
    rotulo = 'Faltam para fechar o mês';
    frase = `Faltam ${valorFalado(centavos)} para fechar o mês`;
  }

  return (
    <div>
      <p className="sr-only">{frase}</p>
      <div aria-hidden="true">
        <span className="mb-1 block text-texto-suave">{rotulo}</span>
        <span className="flex items-baseline gap-1.5">
          <span
            data-testid="numero-valor"
            className={`numero-heroi font-display font-bold ${positivo ? 'text-numero' : 'text-apertado-ink'}`}
          >
            {!positivo && r.disponivel < 0 && '−'}
            <span className="numero-rs">R$</span>
            {inteiro}
            <span className="numero-cent">,{cent}</span>
          </span>
          {positivo && <span className="text-[0.8125rem] font-semibold text-texto-suave">/dia</span>}
        </span>
      </div>
    </div>
  );
}

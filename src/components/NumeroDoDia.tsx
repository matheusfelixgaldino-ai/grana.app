import { useRef, type CSSProperties } from 'react';
import { formatarBRL, valorFalado } from '@/lib/dinheiro';
import type { ResumoFolego } from '@/lib/folego/tipos';
import { metasLevamOResto } from '@/lib/folego/calculo';
import { useNumeroRolando } from '@/lib/movimento/numero';

function partes(centavos: number) {
  const abs = Math.abs(centavos);
  return {
    inteiro: Math.floor(abs / 100).toLocaleString('pt-BR'),
    cent: String(abs % 100).padStart(2, '0'),
  };
}

const LARG = { moeda: 0.43, menos: 0.15, digito: 0.57, ponto: 0.2, centavos: 0.62 };

interface Leitura {
  rotulo: string;
  frase: string;
  centavos: number;
  negativo: boolean;
  alerta: boolean;
  porDia: boolean;
  /** Linha de apoio sob o número: de qual R$ por dia sai o que resta hoje. */
  origem?: string;
}

/** Decide o que o número herói mostra (DESIGN.md › Número do dia). */
function ler(r: ResumoFolego): Leitura {
  if (r.disponivel < 0) {
    return {
      rotulo: 'Faltam para fechar o mês',
      frase: `Faltam ${valorFalado(r.disponivel)} para fechar o mês`,
      centavos: r.disponivel, negativo: true, alerta: true, porDia: false,
    };
  }
  if (metasLevamOResto(r)) {
    // Meta é escolha, não dívida: zero sem coral; a frase de contexto oferece pular.
    const rotulo = 'Depois das metas, sobra para hoje';
    return { rotulo, frase: `${rotulo} ${valorFalado(0)}`, centavos: 0, negativo: false, alerta: false, porDia: false };
  }
  if (r.disponivel === 0) {
    const rotulo = 'Seu dinheiro do mês acabou';
    return { rotulo, frase: rotulo, centavos: 0, negativo: false, alerta: true, porDia: false };
  }
  if (r.restanteHoje < 0) {
    return {
      rotulo: 'Você passou da cota de hoje em',
      frase: `Você passou da cota de hoje em ${valorFalado(r.restanteHoje)}`,
      centavos: r.restanteHoje, negativo: true, alerta: true, porDia: false,
    };
  }
  if (r.restanteHoje === 0 && r.gastoHoje === 0) {
    // Cota que arredonda para zero (menos de 1 centavo por dia), sem gasto hoje: ainda sobra algum dinheiro.
    // Mostra o que sobra até o fim do mês, sem dizer que a cota foi usada nem que o dinheiro acabou (issue #4).
    const rotulo = 'Sobra até o fim do mês';
    return {
      rotulo,
      frase: `${rotulo} ${valorFalado(r.disponivel)}, menos de ${valorFalado(1)} por dia`,
      centavos: r.disponivel, negativo: false, alerta: false, porDia: false,
      origem: `menos de ${formatarBRL(1)} por dia`,
    };
  }
  if (r.restanteHoje === 0) {
    const rotulo = 'Você já usou a cota de hoje';
    return { rotulo, frase: rotulo, centavos: 0, negativo: false, alerta: true, porDia: false };
  }
  if (r.gastoHoje > 0) {
    return {
      rotulo: 'Ainda dá para gastar hoje',
      frase: `Ainda dá para gastar hoje ${valorFalado(r.restanteHoje)}, dos ${valorFalado(r.cotaDoDia)} por dia`,
      centavos: r.restanteHoje, negativo: false, alerta: false, porDia: false,
      origem: `dos ${formatarBRL(r.cotaDoDia)} por dia`,
    };
  }
  return {
    rotulo: 'Você pode gastar hoje',
    frase: `Você pode gastar hoje ${valorFalado(r.restanteHoje)} por dia`,
    centavos: r.restanteHoje, negativo: false, alerta: false, porDia: true,
  };
}

/**
 * Largura do valor em em (da fonte do número), para o CSS encolher valores longos até caberem no cartão:
 * medidas da Bricolage 750 com o tracking de .numero-bloco, usando o dígito mais largo.
 */
export function larguraEmEm(inteiro: string, negativo: boolean): number {
  const digitos = inteiro.replace(/\D/g, '').length;
  const pontos = inteiro.length - digitos;
  return Number((LARG.moeda + (negativo ? LARG.menos : 0) + digitos * LARG.digito + pontos * LARG.ponto + LARG.centavos).toFixed(3));
}

const FONTE_BLOCO = 'numero-bloco font-display whitespace-nowrap transition-colors duration-200';

/** O número no cartão principal do Início, que rola até o valor (DESIGN.md › Movimento). */
function NumeroNoBloco({ leitura: l }: { leitura: Leitura }) {
  const { inteiro, cent } = partes(l.centavos);
  const cor = l.alerta ? 'text-bloco-apertado' : 'text-bloco-numero';
  const medidas = { '--larg': larguraEmEm(inteiro, l.negativo), '--sobra': l.porDia ? '2.5rem' : '0rem' } as CSSProperties;
  const caixa = useRef<HTMLSpanElement>(null);
  const valor = useRef<HTMLSpanElement>(null);
  useNumeroRolando(caixa, valor, l.centavos, cor, FONTE_BLOCO);
  return (
    <div className="text-bloco-texto-suave">
      <p className="sr-only">{l.frase}</p>
      <div aria-hidden="true">
        <span className="block">{l.rotulo}</span>
        <span ref={caixa} className="numero-caixa relative mt-1.5 mb-2.5 flex items-end gap-1.5" style={medidas}>
          <span ref={valor} data-testid="numero-valor" className={`${FONTE_BLOCO} flex ${cor}`}>
            <span className="numero-bloco-rs">{l.negativo && '−'}R$</span>
            {inteiro}
            <span className="numero-bloco-cent">,{cent}</span>
          </span>
          {l.porDia && <span className="pb-1 text-[0.8125rem] font-semibold">/dia</span>}
        </span>
        {l.origem && <span className="block">{l.origem}</span>}
      </div>
    </div>
  );
}

/**
 * O número herói: quanto ainda dá para gastar hoje (cota do dia − gasto de hoje),
 * ou o total que falta quando as contas passam do saldo.
 */
export function NumeroDoDia({ resumo, noBloco = false }: { resumo: ResumoFolego; noBloco?: boolean }) {
  const l = ler(resumo);
  if (noBloco) return <NumeroNoBloco leitura={l} />;
  const { inteiro, cent } = partes(l.centavos);

  return (
    <div>
      <p className="sr-only">{l.frase}</p>
      <div aria-hidden="true">
        <span className="mb-1 block text-texto-suave">{l.rotulo}</span>
        <span className="flex items-baseline gap-1.5">
          <span
            data-testid="numero-valor"
            className={`numero-heroi font-display font-bold ${l.alerta ? 'text-apertado-ink' : 'text-numero'}`}
          >
            {l.negativo && '−'}
            <span className="numero-rs">R$</span>
            {inteiro}
            <span className="numero-cent">,{cent}</span>
          </span>
          {l.porDia && <span className="text-[0.8125rem] font-semibold text-texto-suave">/dia</span>}
        </span>
        {l.origem && <span className="mt-2 block text-texto-suave">{l.origem}</span>}
      </div>
    </div>
  );
}

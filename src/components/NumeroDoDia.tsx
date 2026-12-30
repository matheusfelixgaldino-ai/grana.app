import { useRef, type CSSProperties } from 'react';
import type { ResumoFolego } from '@/lib/folego/tipos';
import { lerNumeroDoDia } from '@/lib/folego/leitura';
import { useNumeroRolando } from '@/lib/movimento/numero';

function partes(centavos: number) {
  const abs = Math.abs(centavos);
  return {
    inteiro: Math.floor(abs / 100).toLocaleString('pt-BR'),
    cent: String(abs % 100).padStart(2, '0'),
  };
}

const LARG = { moeda: 0.43, menos: 0.15, digito: 0.57, ponto: 0.2, centavos: 0.62 };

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

/**
 * O número herói: quanto ainda dá para gastar hoje (cota do dia − gasto de hoje),
 * ou o total que falta quando as contas passam do saldo. Fica no cartão principal do Início e na abertura de /sobre
 * (`naApresentacao`), e nos dois rola até o valor (DESIGN.md › Movimento).
 */
export function NumeroDoDia({ resumo, naApresentacao = false }: { resumo: ResumoFolego; naApresentacao?: boolean }) {
  const l = lerNumeroDoDia(resumo);
  const { inteiro, cent } = partes(l.centavos);
  const cor = l.alerta ? 'text-bloco-apertado' : 'text-bloco-numero';
  const medidas = { '--larg': larguraEmEm(inteiro, l.negativo), '--sobra': l.porDia ? '2.5rem' : '0rem' } as CSSProperties;
  const caixa = useRef<HTMLSpanElement>(null);
  const valor = useRef<HTMLSpanElement>(null);
  useNumeroRolando(caixa, valor, l.centavos, cor, FONTE_BLOCO, naApresentacao);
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

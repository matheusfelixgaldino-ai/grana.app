import { formatarBRL, valorFalado } from '@/lib/dinheiro';
import type { ResumoOrcamento } from './calculo';

/**
 * Frases do orçamento (spec da Fase 4 › Textos). Nunca usam as palavras da régua (folgado, no limite,
 * apertado, fôlego, cobertura), e a sobra nunca aparece como permissão maior que o dinheiro que existe.
 */
const dias = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`;
const sobram = (centavos: number) => `${centavos < 200 ? 'sobra' : 'sobram'} ${formatarBRL(centavos)}`;
const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function fraseInicio(r: ResumoOrcamento): string {
  if (r.estado === 'passou') return `Passou ${formatarBRL(-r.restante)} do orçamento de ${formatarBRL(r.orcamento)}`;
  if (r.estado === 'indo-rapido') return `Indo rápido: já foi ${Math.floor(r.parteUsada * 100)}% de ${formatarBRL(r.orcamento)}`;
  return `de ${formatarBRL(r.orcamento)}`;
}

/** `disponivel`: o dinheiro do mês de verdade (R$ por dia), para a sobra do orçamento nunca parecer maior que ele. */
export function fraseDetalhe(r: ResumoOrcamento, disponivel: number): string {
  if (r.estado === 'passou') return `Passou ${formatarBRL(-r.restante)} do orçamento. Se o mês mudou, mude o valor.`;
  if (r.restante === 0) {
    const depoisDeHoje = r.diasRestantes - 1;
    if (depoisDeHoje === 0) return 'Você usou todo o orçamento.';
    return `Você usou todo o orçamento. Ainda ${depoisDeHoje === 1 ? 'falta' : 'faltam'} ${dias(depoisDeHoje)}.`;
  }
  let frase: string;
  if (r.restante > disponivel) {
    const dinheiro = disponivel > 0 ? `você tem ${formatarBRL(disponivel)} até o fim do mês` : 'seu dinheiro do mês já está comprometido';
    frase = `${sobram(r.restante)} no orçamento, mas ${dinheiro}.`;
  } else {
    frase = `${sobram(r.restante)} para ${r.diasRestantes === 1 ? 'hoje' : dias(r.diasRestantes)}.`;
  }
  return r.estado === 'indo-rapido' ? `Indo rápido: ${frase}` : maiuscula(frase);
}

/** aria-valuetext da barra: os dois números e o tempo, em frase. */
export function textoMedidor(r: ResumoOrcamento): string {
  return `${valorFalado(r.gasto)} de ${valorFalado(r.orcamento)}. Já passaram ${r.dia} dos ${r.diasNoMes} dias do mês.`;
}

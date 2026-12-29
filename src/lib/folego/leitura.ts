import { formatarBRL, valorFalado } from '@/lib/dinheiro';
import { metasLevamOResto } from './calculo';
import type { ResumoFolego } from './tipos';

/** O que o número do dia diz (DESIGN.md › Número do dia). */
export interface LeituraDoDia {
  rotulo: string;
  /** Frase completa para o leitor de tela, com os valores por extenso. */
  frase: string;
  /** A mesma frase em R$, para o aviso de lançamento salvo. */
  aviso: string;
  centavos: number;
  negativo: boolean;
  alerta: boolean;
  porDia: boolean;
  /** Linha de apoio sob o número: de qual R$ por dia sai o que resta hoje. */
  origem?: string;
}

type Dizer = (centavos: number) => string;
const emReais: Dizer = (centavos) => formatarBRL(Math.abs(centavos));

/** `texto` vale para os dois jeitos de dizer o valor; `complemento` só entra na frase do leitor de tela. */
function dizer(texto: (v: Dizer) => string, complemento = '') {
  return { frase: texto(valorFalado) + complemento, aviso: `${texto(emReais)}.` };
}

/** A única regra que decide o que o número do dia mostra: o Início, /sobre e o aviso de lançamento salvo leem daqui. */
export function lerNumeroDoDia(r: ResumoFolego): LeituraDoDia {
  if (r.disponivel < 0) {
    return {
      rotulo: 'Faltam para fechar o mês',
      ...dizer((v) => `Faltam ${v(r.disponivel)} para fechar o mês`),
      centavos: r.disponivel, negativo: true, alerta: true, porDia: false,
    };
  }
  if (metasLevamOResto(r)) {
    // Meta é escolha, não dívida: zero sem coral; a frase de contexto oferece pular.
    const rotulo = 'Depois das metas, sobra para hoje';
    return { rotulo, ...dizer((v) => `${rotulo} ${v(0)}`), centavos: 0, negativo: false, alerta: false, porDia: false };
  }
  if (r.disponivel === 0) {
    const rotulo = 'Seu dinheiro do mês acabou';
    return { rotulo, ...dizer(() => rotulo), centavos: 0, negativo: false, alerta: true, porDia: false };
  }
  if (r.restanteHoje < 0) {
    const rotulo = 'Você passou da cota de hoje em';
    return { rotulo, ...dizer((v) => `${rotulo} ${v(r.restanteHoje)}`), centavos: r.restanteHoje, negativo: true, alerta: true, porDia: false };
  }
  if (r.restanteHoje === 0 && r.gastoHoje === 0) {
    // Cota que arredonda para zero (menos de 1 centavo por dia), sem gasto hoje: ainda sobra algum dinheiro.
    // Mostra o que sobra até o fim do mês, sem dizer que a cota foi usada nem que o dinheiro acabou (issue #4).
    const rotulo = 'Sobra até o fim do mês';
    return {
      rotulo,
      ...dizer((v) => `${rotulo} ${v(r.disponivel)}`, `, menos de ${valorFalado(1)} por dia`),
      centavos: r.disponivel, negativo: false, alerta: false, porDia: false,
      origem: `menos de ${formatarBRL(1)} por dia`,
    };
  }
  if (r.restanteHoje === 0) {
    const rotulo = 'Você já usou a cota de hoje';
    return { rotulo, ...dizer(() => rotulo), centavos: 0, negativo: false, alerta: true, porDia: false };
  }
  if (r.gastoHoje > 0) {
    const rotulo = 'Ainda dá para gastar hoje';
    return {
      rotulo,
      ...dizer((v) => `${rotulo} ${v(r.restanteHoje)}`, `, dos ${valorFalado(r.cotaDoDia)} por dia`),
      centavos: r.restanteHoje, negativo: false, alerta: false, porDia: false,
      origem: `dos ${formatarBRL(r.cotaDoDia)} por dia`,
    };
  }
  const rotulo = 'Você pode gastar hoje';
  return { rotulo, ...dizer((v) => `${rotulo} ${v(r.restanteHoje)} por dia`), centavos: r.restanteHoje, negativo: false, alerta: false, porDia: true };
}

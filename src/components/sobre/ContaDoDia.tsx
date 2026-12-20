'use client';

import { useId, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { NumeroDoDia } from '@/components/NumeroDoDia';
import { ERRO_VALOR } from '@/components/CampoValor';
import { formatarDataCurta, ultimoDiaDoMes } from '@/lib/datas';
import { formatarBRL, parseValorBRL } from '@/lib/dinheiro';
import { lerSimulacao, simularDia } from '@/lib/landing/simulacao';
import { useHojeCliente } from './useHojeCliente';

const dias = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`;

/** Formata ao sair do campo, como o CampoValor do app. */
function formatar(texto: string): string {
  const c = parseValorBRL(texto);
  return c === null ? texto : (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function Lacuna({ id, rotulo, valor, erro, idErro, onChange }: {
  id: string; rotulo: string; valor: string; erro: boolean; idErro: string; onChange(v: string): void;
}) {
  return (
    <span
      className={`lacuna mx-0.5 inline-flex items-baseline gap-1 rounded-full border bg-superficie px-[0.6em] align-baseline ${
        erro ? 'border-apertado-ink' : 'border-linha-forte'
      }`}
    >
      <label htmlFor={id} className="sr-only">{rotulo}</label>
      <span aria-hidden="true" className="text-[0.7em] font-semibold text-texto-suave">R$</span>
      <input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        placeholder="0,00"
        value={valor}
        aria-invalid={erro || undefined}
        aria-describedby={erro ? idErro : undefined}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => onChange(formatar(valor))}
        size={Math.max(4, valor.length)}
        className="valor min-h-11 min-w-0 bg-transparent py-[0.15em] font-semibold text-numero outline-none placeholder:text-texto-suave"
      />
    </span>
  );
}

/**
 * A conta do R$ por dia feita na própria apresentação: a frase tem duas lacunas e o número
 * responde enquanto a pessoa digita. Usa o mesmo cálculo e o mesmo número herói do Início.
 * Nada é salvo.
 */
export function ContaDoDia() {
  const id = useId();
  const hoje = useHojeCliente();
  const [saldo, setSaldo] = useState('1.200,00');
  const [contas, setContas] = useState('350,00');

  const valores = lerSimulacao(saldo, contas);
  const erroSaldo = saldo.trim() !== '' && parseValorBRL(saldo) === null;
  const erroContas = contas.trim() !== '' && parseValorBRL(contas) === null;
  const idErro = `${id}-erro`;
  const r = valores && hoje ? simularDia({ ...valores, hoje }) : null;

  return (
    <div className="flex flex-col gap-6">
      <p className="frase-conta max-w-[34ch] font-medium">
        Tenho{' '}
        <Lacuna id={`${id}-saldo`} rotulo="Quanto você tem hoje, em reais" valor={saldo} erro={erroSaldo} idErro={idErro} onChange={setSaldo} />{' '}
        hoje e{' '}
        <Lacuna id={`${id}-contas`} rotulo="Contas que ainda vencem este mês, em reais (opcional)" valor={contas} erro={erroContas} idErro={idErro} onChange={setContas} />{' '}
        de contas para pagar até o fim do mês.
      </p>
      {(erroSaldo || erroContas) && (
        <p id={idErro} className="flex items-center gap-1.5 text-[0.8125rem] font-semibold text-apertado-ink">
          <CircleAlert size={16} aria-hidden="true" />
          {ERRO_VALOR}
        </p>
      )}

      {/* output = região viva educada: o leitor de tela lê o novo número quando a pessoa para de digitar. */}
      <output htmlFor={`${id}-saldo ${id}-contas`} className="block min-h-[11rem] lg:min-h-[12.5rem]">
        {r && hoje ? (
          <span key={r.restanteHoje} className="numero-entra flex flex-col gap-3">
            <NumeroDoDia resumo={r} />
            <span className="max-w-[46ch] text-texto-suave">
              {r.disponivel > 0
                ? `São ${formatarBRL(r.disponivel)} divididos pelos ${dias(r.diasRestantes)} até ${formatarDataCurta(ultimoDiaDoMes(hoje))}, contando hoje.`
                : 'As contas do mês passam do que você tem hoje. No app, você vê o que ainda vence e decide o que dá para mover.'}
            </span>
          </span>
        ) : (
          !valores && <span className="block pt-4 text-texto-suave">Digite quanto você tem hoje para ver o seu R$ por dia.</span>
        )}
      </output>
    </div>
  );
}

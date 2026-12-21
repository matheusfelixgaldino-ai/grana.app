'use client';

import { useEffect, useId, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { NumeroDoDia } from '@/components/NumeroDoDia';
import { formatarDataCurta, ultimoDiaDoMes, type DataISO } from '@/lib/datas';
import { formatarBRL, parseValorBRL, valorFalado } from '@/lib/dinheiro';
import { lerSimulacao, simularDia } from '@/lib/landing/simulacao';
import type { ResumoFolego } from '@/lib/folego/tipos';
import { useHojeCliente } from './useHojeCliente';

const ERRO_SALDO = 'Digite quanto você tem, por exemplo 1.200,00.';
const ERRO_CONTAS = 'Digite o valor das contas, por exemplo 350,00, ou deixe em branco.';
const PEDIR_SALDO = 'Digite quanto você tem hoje para ver o seu R$ por dia.';
/** Tempo sem digitar antes de anunciar o novo número ao leitor de tela. */
const ESPERA_ANUNCIO = 500;

/** Formata ao sair do campo, como o CampoValor do app. */
function formatar(texto: string): string {
  const c = parseValorBRL(texto);
  return c === null ? texto : (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** A linha de apoio sob o número: de onde ele sai. */
function apoio(r: ResumoFolego, hoje: DataISO): string {
  if (r.disponivel < 0) return 'As contas do mês passam do que você tem hoje. No app, você vê o que ainda vence e decide o que dá para mover.';
  if (r.disponivel === 0) return 'As contas do mês levam tudo o que você tem hoje.';
  if (r.diasRestantes === 1) return `Hoje é o último dia do mês: os ${formatarBRL(r.disponivel)} são todos para hoje.`;
  return `São ${formatarBRL(r.disponivel)} divididos pelos ${r.diasRestantes} dias até ${formatarDataCurta(ultimoDiaDoMes(hoje))}, contando hoje.`;
}

/** O que o leitor de tela ouve (o mesmo que o NumeroDoDia diz, sem gasto de hoje na simulação). */
function falado(r: ResumoFolego): string {
  if (r.disponivel < 0) return `Faltam ${valorFalado(r.disponivel)} para fechar o mês.`;
  if (r.disponivel === 0) return 'Seu dinheiro do mês acabou.';
  return `Você pode gastar hoje ${valorFalado(r.restanteHoje)} por dia.`;
}

function Lacuna({ id, rotulo, valor, erro, onChange }: {
  id: string; rotulo: string; valor: string; erro: string | null; onChange(v: string): void;
}) {
  return (
    <span
      className={`lacuna mx-0.5 inline-flex max-w-full items-baseline gap-1 rounded-full border bg-superficie px-[0.6em] align-baseline ${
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
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? `${id}-erro` : undefined}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => onChange(formatar(valor))}
        size={Math.max(4, valor.length)}
        className="valor min-h-11 min-w-0 max-w-full bg-transparent py-[0.15em] font-semibold text-numero outline-none placeholder:text-texto-suave"
      />
    </span>
  );
}

function Erro({ id, texto }: { id: string; texto: string }) {
  return (
    <p id={id} className="flex items-center gap-1.5 text-[0.8125rem] font-semibold text-apertado-ink">
      <CircleAlert size={16} aria-hidden="true" className="shrink-0" />
      {texto}
    </p>
  );
}

/**
 * A conta do R$ por dia feita na própria apresentação: a frase tem duas lacunas e o número
 * responde enquanto a pessoa digita. Usa o mesmo cálculo e o mesmo número herói do Início.
 * Nada é salvo. O resultado visível não é região viva: um status separado anuncia o número
 * meio segundo depois que a pessoa para de digitar.
 */
export function ContaDoDia() {
  const id = useId();
  const hoje = useHojeCliente();
  const [saldo, setSaldo] = useState('1.200,00');
  const [contas, setContas] = useState('350,00');

  const valores = lerSimulacao(saldo, contas);
  const saldoVazio = saldo.trim() === '';
  const erroSaldo = !saldoVazio && parseValorBRL(saldo) === null ? ERRO_SALDO : null;
  const erroContas = contas.trim() !== '' && parseValorBRL(contas) === null ? ERRO_CONTAS : null;
  const r = valores && hoje ? simularDia({ ...valores, hoje }) : null;

  const textoAnuncio = r ? falado(r) : saldoVazio ? PEDIR_SALDO : '';
  const [anuncio, setAnuncio] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setAnuncio(textoAnuncio), ESPERA_ANUNCIO);
    return () => clearTimeout(t);
  }, [textoAnuncio]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="frase-conta max-w-[34ch] font-medium">
          Tenho{' '}
          <Lacuna id={`${id}-saldo`} rotulo="Quanto você tem hoje, em reais" valor={saldo} erro={erroSaldo} onChange={setSaldo} />{' '}
          hoje e{' '}
          <Lacuna id={`${id}-contas`} rotulo="Contas que ainda vencem este mês, em reais (opcional)" valor={contas} erro={erroContas} onChange={setContas} />{' '}
          de contas para pagar até o fim do mês.
        </p>
        {erroSaldo && <Erro id={`${id}-saldo-erro`} texto={erroSaldo} />}
        {erroContas && <Erro id={`${id}-contas-erro`} texto={erroContas} />}
      </div>

      <p role="status" className="sr-only">{anuncio}</p>

      {/* Lugar reservado: o número aparece logo após a hidratação sem empurrar o resto da página. */}
      <div className="min-h-[11rem] lg:min-h-[12.5rem]">
        {r && hoje ? (
          <div className="flex flex-col gap-3">
            <div key={r.restanteHoje} className="numero-entra">
              <NumeroDoDia resumo={r} />
            </div>
            <p className="max-w-[46ch] text-texto-suave">{apoio(r, hoje)}</p>
          </div>
        ) : (
          saldoVazio && <p className="pt-4 text-texto-suave">{PEDIR_SALDO}</p>
        )}
      </div>
    </div>
  );
}

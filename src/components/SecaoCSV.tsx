'use client';

import { useId, useState, type ChangeEvent } from 'react';
import { CircleAlert, Download, Upload } from 'lucide-react';
import { CartaoSecao } from '@/components/CartaoSecao';
import { botaoSecundario } from '@/components/estilos';
import { decodificarCSV, exportarCSV, importarCSV, LIMITE_CATEGORIAS_NOVAS, type ResultadoImportacao } from '@/lib/csv';
import { nomeDeOutros } from '@/lib/categorias/regras';
import { baixar } from '@/lib/baixar';
import { sincronizar, useGrana } from '@/lib/dados/store';
import { useGravacao } from '@/lib/dados/useGravacao';
import type { Lancamento } from '@/lib/folego/tipos';
import { hojeLocal } from '@/lib/datas';

export const LIMITE_CSV_BYTES = 2 * 1024 * 1024;

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

type Estado =
  | { fase: 'parado' }
  | { fase: 'erro'; mensagem: string }
  | { fase: 'revisando'; texto: string; resultado: ResultadoImportacao }
  | { fase: 'importado'; quantos: number; base: Lancamento[] };

/** Ajustes › Planilha (CSV): exportar os lançamentos e importar com revisão antes de gravar. Não é a cópia de segurança. */
export function SecaoCSV() {
  const { lancamentos, categorias, importarLancamentos } = useGrana();
  const [estado, setEstado] = useState<Estado>({ fase: 'parado' });
  const salvou = useGravacao() === 'ok';
  const idArquivo = useId();

  async function escolher(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    if (arquivo.size > LIMITE_CSV_BYTES) return setEstado({ fase: 'erro', mensagem: 'Arquivo muito grande (máx. 2 MB)' });
    const texto = decodificarCSV(await arquivo.arrayBuffer());
    setEstado({ fase: 'revisando', texto, resultado: importarCSV(texto, lancamentos, categorias) });
  }

  function importar(texto: string) {
    // Confere de novo com o que há agora: outra aba pode ter importado o mesmo arquivo.
    sincronizar();
    const agora = useGrana.getState();
    const resultado = importarCSV(texto, agora.lancamentos, agora.categorias);
    importarLancamentos(resultado.validas, resultado.categoriasNovas);
    setEstado({ fase: 'importado', quantos: resultado.validas.length, base: useGrana.getState().lancamentos });
  }

  function exportar() {
    baixar(`grana-${hojeLocal()}.csv`, exportarCSV(lancamentos, categorias), 'text/csv');
  }

  return (
    <CartaoSecao
      id="secao-csv"
      titulo="Planilha (CSV)"
      apoio="Só os lançamentos, para abrir numa planilha ou trazer um histórico. Não é uma cópia de segurança: saldo, contas, metas e orçamentos ficam de fora. Para importar, o arquivo precisa das colunas data, tipo, descricao e valor; categoria é opcional."
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <button type="button" onClick={exportar} className={`${botaoSecundario} gap-2`}>
            <Download size={20} aria-hidden="true" />
            Exportar CSV
          </button>
          <div>
            <input id={idArquivo} type="file" accept=".csv,text/csv" onChange={escolher} className="peer sr-only" />
            <label
              htmlFor={idArquivo}
              className={`${botaoSecundario} cursor-pointer gap-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--foco)]`}
            >
              <Upload size={20} aria-hidden="true" />
              Importar CSV
            </label>
          </div>
        </div>

        <div role="status" aria-live="polite" className="empty:hidden">
          {estado.fase === 'erro' && (
            <p className="flex items-center gap-2 font-semibold text-apertado-ink">
              <CircleAlert size={18} aria-hidden="true" />
              {estado.mensagem}
            </p>
          )}
          {estado.fase === 'importado' && estado.base === lancamentos && (
            <p className={`font-semibold ${salvou ? 'text-folgado-ink' : 'text-apertado-ink'}`}>
              {salvou
                ? plural(estado.quantos, 'lançamento importado', 'lançamentos importados')
                : `${plural(estado.quantos, 'lançamento na tela, ainda não salvo', 'lançamentos na tela, ainda não salvos')} neste aparelho`}
            </p>
          )}
          {estado.fase === 'revisando' && <Resumo r={estado.resultado} outros={nomeDeOutros(categorias)} />}
        </div>

        {estado.fase === 'revisando' && estado.resultado.validas.length > 0 && (
          <div className="flex flex-col gap-2">
            <button type="button" onClick={() => importar(estado.texto)} className={botaoSecundario}>
              Importar {plural(estado.resultado.validas.length, 'lançamento', 'lançamentos')}
            </button>
            <button
              type="button"
              onClick={() => setEstado({ fase: 'parado' })}
              className="min-h-12 font-semibold text-texto-suave underline-offset-4 hover:underline"
            >
              Cancelar
            </button>
          </div>
        )}
      </div>
    </CartaoSecao>
  );
}

function Resumo({ r, outros }: { r: ResultadoImportacao; outros: string }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="font-semibold">
        {plural(r.validas.length, 'lançamento pronto', 'lançamentos prontos')} para importar ·{' '}
        {plural(r.erros.length, 'linha com erro', 'linhas com erro')} · {plural(r.duplicadas, 'repetido', 'repetidos')}
      </p>
      {r.categoriasNovas.length > 0 && (
        <p>
          Cria {plural(r.categoriasNovas.length, 'categoria nova', 'categorias novas')}: {r.categoriasNovas.join(', ')}.
        </p>
      )}
      {r.categoriasForaDoLimite > 0 && (
        <p className="text-texto-suave">
          {plural(r.categoriasForaDoLimite, 'categoria passou', 'categorias passaram')} do limite de {LIMITE_CATEGORIAS_NOVAS}. Os gastos{' '}
          {r.categoriasForaDoLimite === 1 ? 'dela' : 'delas'} vão para {outros}.
        </p>
      )}
      {r.erros.length > 0 && (
        <ul aria-label="Linhas com erro" className="flex max-h-48 flex-col gap-1 overflow-y-auto text-sm text-apertado-ink">
          {r.erros.map((e) => (
            <li key={e.linha}>
              Linha {e.linha}: {e.mensagem}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

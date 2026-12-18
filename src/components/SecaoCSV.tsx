'use client';

import { useId, useState, type ChangeEvent } from 'react';
import { CircleAlert, Download, Upload } from 'lucide-react';
import { botaoSecundario, cartao, tituloSecao } from '@/components/estilos';
import { decodificarCSV, exportarCSV, importarCSV, LIMITE_CATEGORIAS_NOVAS, type ResultadoImportacao } from '@/lib/csv';
import { nomeDeOutros } from '@/lib/categorias/regras';
import { useGrana } from '@/lib/dados/store';
import { hojeLocal } from '@/lib/datas';

export const LIMITE_CSV_BYTES = 2 * 1024 * 1024;
/** O iOS Safari ainda lê o arquivo depois do clique: liberar o link na hora aborta o download. */
export const DEMORA_LIBERAR_DOWNLOAD_MS = 10_000;

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

type Estado =
  | { fase: 'parado' }
  | { fase: 'erro'; mensagem: string }
  | { fase: 'revisando'; resultado: ResultadoImportacao }
  | { fase: 'importado'; quantos: number };

/** Ajustes › Seus dados (CSV): exportar tudo e importar com revisão antes de gravar. */
export function SecaoCSV() {
  const { lancamentos, categorias, importarLancamentos } = useGrana();
  const [estado, setEstado] = useState<Estado>({ fase: 'parado' });
  const idArquivo = useId();

  async function escolher(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    if (arquivo.size > LIMITE_CSV_BYTES) return setEstado({ fase: 'erro', mensagem: 'Arquivo muito grande (máx. 2 MB)' });
    const texto = decodificarCSV(await arquivo.arrayBuffer());
    setEstado({ fase: 'revisando', resultado: importarCSV(texto, lancamentos, categorias) });
  }

  function importar(resultado: ResultadoImportacao) {
    importarLancamentos(resultado.validas, resultado.categoriasNovas);
    setEstado({ fase: 'importado', quantos: resultado.validas.length });
  }

  function exportar() {
    const url = URL.createObjectURL(new Blob([exportarCSV(lancamentos, categorias)], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `grana-${hojeLocal()}.csv`;
    a.hidden = true;
    // Na página no momento do clique: algumas versões do Safari ignoram clique em link solto.
    document.body.append(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, DEMORA_LIBERAR_DOWNLOAD_MS);
  }

  return (
    <section aria-labelledby="secao-csv" className="flex flex-col gap-3">
      <h2 id="secao-csv" className={tituloSecao}>
        Seus dados (CSV)
      </h2>
      <p className="text-texto-suave">
        Seus dados ficam só neste aparelho. Exporte para guardar uma cópia ou abrir numa planilha; importe um CSV com as
        colunas data, tipo, descricao e valor. A coluna categoria é opcional.
      </p>
      <div className={`${cartao} flex flex-col gap-4`}>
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

        <div role="status" aria-live="polite" className="empty:hidden">
          {estado.fase === 'erro' && (
            <p className="flex items-center gap-2 font-semibold text-apertado-ink">
              <CircleAlert size={18} aria-hidden="true" />
              {estado.mensagem}
            </p>
          )}
          {estado.fase === 'importado' && (
            <p className="font-semibold text-folgado-ink">{plural(estado.quantos, 'lançamento importado', 'lançamentos importados')}</p>
          )}
          {estado.fase === 'revisando' && <Resumo r={estado.resultado} outros={nomeDeOutros(categorias)} />}
        </div>

        {estado.fase === 'revisando' && estado.resultado.validas.length > 0 && (
          <div className="flex flex-col gap-2">
            <button type="button" onClick={() => importar(estado.resultado)} className={botaoSecundario}>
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
    </section>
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

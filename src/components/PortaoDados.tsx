'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Download, FileWarning, LockKeyhole } from 'lucide-react';
import { botaoPrimario, botaoSecundario, tituloTela } from '@/components/estilos';
import { RestaurarCopia } from '@/components/RestaurarCopia';
import { baixar } from '@/lib/baixar';
import { CHAVE_DADOS } from '@/lib/dados/gravacao';
import { leituraFalhou, restaurarSobreIlegiveis, useGrana } from '@/lib/dados/store';
import { hojeLocal } from '@/lib/datas';
import { useArmazenamento } from '@/lib/dados/useHidratado';
import { useSincronia } from '@/lib/dados/useSincronia';

/**
 * Só deixa o app aparecer se o armazenamento do navegador funciona. Sem isso, a tela ficaria
 * presa em "Carregando…" (dados corrompidos) ou quebraria (armazenamento bloqueado).
 */
export function PortaoDados({ children }: { children: ReactNode }) {
  const estado = useArmazenamento();
  useSincronia();
  // Os dados voltaram a ser legíveis e esta tela saiu com o foco nela: ele vai para o conteúdo.
  const anterior = useRef(estado);
  useEffect(() => {
    if (anterior.current === 'ilegivel' && estado === 'pronto') document.getElementById('conteudo')?.focus({ preventScroll: true });
    if (estado !== 'carregando') anterior.current = estado;
  }, [estado]);
  if (estado === 'bloqueado' || estado === 'ilegivel') return <ErroArmazenamento tipo={estado} />;
  return <>{children}</>;
}

function ErroArmazenamento({ tipo }: { tipo: 'bloqueado' | 'ilegivel' }) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const manter = useRef<HTMLButtonElement>(null);
  const [confirmando, setConfirmando] = useState(false);
  const Icone = tipo === 'bloqueado' ? LockKeyhole : FileWarning;

  // A tela substitui o app inteiro: o foco vai para o título, e o leitor de tela começa por ele.
  useEffect(() => titulo.current?.focus(), []);
  useEffect(() => {
    if (confirmando) manter.current?.focus();
  }, [confirmando]);

  function tentarDeNovo() {
    if (tipo === 'bloqueado') window.location.reload();
    else void useGrana.persist.rehydrate();
  }

  function apagar() {
    // Outra aba pode ter consertado os dados desde que esta tela abriu: só apaga o que segue ilegível.
    void useGrana.persist.rehydrate();
    if (!leituraFalhou()) return;
    useGrana.persist.clearStorage();
    void useGrana.persist.rehydrate();
  }

  /** O texto como está gravado, sem interpretar: serve para tentar recuperar depois. */
  function baixarBruto() {
    baixar(`grana-dados-com-problema-${hojeLocal()}.txt`, window.localStorage.getItem(CHAVE_DADOS) ?? '', 'text/plain');
  }
  const botaoBruto = (
    <button type="button" onClick={baixarBruto} className={`${botaoSecundario} gap-2`}>
      <Download size={20} aria-hidden="true" />
      Baixar os dados com problema
    </button>
  );

  return (
    <main
      aria-labelledby="erro-armazenamento"
      className="mx-auto flex w-full max-w-[480px] flex-col gap-6 px-6 pb-[calc(3rem+env(safe-area-inset-bottom))] pt-12 md:max-w-[560px] md:px-8"
    >
      <span className="flex size-14 items-center justify-center rounded-full bg-secundario-fundo text-secundario-texto">
        <Icone size={26} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-3">
        <h1 id="erro-armazenamento" ref={titulo} tabIndex={-1} className={`${tituloTela} outline-none max-lg:text-[min(1.75rem,11vw)]`}>
          Não conseguimos acessar seus dados neste navegador
        </h1>
        {tipo === 'bloqueado' ? (
          <>
            <p>O grana guarda tudo só neste aparelho, no armazenamento do navegador, e ele está bloqueado agora.</p>
            <p className="text-texto-suave">Para liberar:</p>
            <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-acao">
              <li>Se esta for uma aba anônima, abra o grana numa aba normal.</li>
              <li>Nas configurações do navegador, permita que este site salve dados (cookies e dados de sites).</li>
            </ul>
          </>
        ) : (
          <p>Os dados salvos aqui estão corrompidos e não dá para lê-los.</p>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <button type="button" onClick={tentarDeNovo} className={botaoPrimario}>
          Tentar de novo
        </button>
        {tipo === 'ilegivel' && (
          <div className="flex flex-col gap-4 rounded-[22px] bg-superficie p-[20px]">
            <p>
              Se você baixou uma cópia de segurança, restaure-a aqui: ela traz tudo de volta. Se só tem um CSV, apague os dados
              daqui e importe o arquivo em Ajustes: voltam os lançamentos, mas não o saldo, as contas, as metas nem os orçamentos.
            </p>
            <RestaurarCopia
              titulo="h2"
              aqui={['Dados que o app não consegue ler']}
              baixarAtual={null}
              onRestaurar={({ dados }) => {
                if (!restaurarSobreIlegiveis(dados)) return 'Não deu para salvar a cópia neste aparelho. Libere espaço e tente de novo. Nada mudou aqui.';
              }}
            />
          </div>
        )}
        {tipo === 'ilegivel' && !confirmando && botaoBruto}
        {tipo === 'ilegivel' &&
          (confirmando ? (
            <div className="flex flex-col gap-3 rounded-[22px] bg-superficie p-5">
              <p className="font-semibold">Isso apaga os dados ilegíveis deste navegador. Não dá para desfazer.</p>
              {botaoBruto}
              <button
                type="button"
                onClick={apagar}
                className="inline-flex min-h-[3.25rem] w-full items-center justify-center rounded-full py-2 text-center leading-tight bg-apertado-tint px-6 font-semibold text-apertado-ink"
              >
                Apagar e começar do zero
              </button>
              <button ref={manter} type="button" onClick={() => setConfirmando(false)} className={botaoSecundario}>
                Manter
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmando(true)}
              className="min-h-12 self-center px-2 font-semibold text-apertado-ink underline-offset-4 hover:underline"
            >
              Apagar dados deste navegador
            </button>
          ))}
      </div>
    </main>
  );
}

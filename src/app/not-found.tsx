import type { Metadata } from 'next';
import Link from 'next/link';
import { botaoPrimario, colunaTela, tituloTela } from '@/components/estilos';

export const metadata: Metadata = { title: 'Página não encontrada' };

/** 404 de qualquer endereço que não existe. Fica na raiz, sem a moldura do app nem dados. */
export default function NaoEncontrada() {
  return (
    <main className={`${colunaTela} gap-6 pb-16 pt-12`}>
      <div className="flex flex-col gap-3">
        <h1 className={tituloTela}>Esta página não existe</h1>
        <p className="text-texto-suave">O endereço pode estar errado, ou a página mudou de lugar. Seus dados continuam neste aparelho.</p>
      </div>
      <Link href="/" className={botaoPrimario}>
        Ir para o Início
      </Link>
    </main>
  );
}

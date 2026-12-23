import type { Metadata } from 'next';
import Link from 'next/link';
import { Captura } from '@/components/sobre/Captura';
import { ContaDoDia } from '@/components/sobre/ContaDoDia';
import { ExemplosRegua, LEGENDA_EXEMPLOS } from '@/components/sobre/ExemplosRegua';
import { botaoPrimario, botaoSecundario } from '@/components/estilos';
import { ROTA_EXEMPLO } from '@/lib/landing/exemplo';
import './sobre.css';

const TITULO = 'grana.app: quanto dá para gastar hoje';
const DESCRICAO =
  'O grana.app tira as contas do mês do que você tem e divide pelos dias que faltam. Sai um número só: quanto dá para gastar hoje sem se apertar até o fim do mês. Sem cadastro, e os dados ficam no seu aparelho.';

export const metadata: Metadata = {
  title: { absolute: TITULO },
  description: DESCRICAO,
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: 'grana.app',
    title: TITULO,
    description: DESCRICAO,
    url: '/sobre',
  },
  twitter: { card: 'summary_large_image', title: TITULO, description: DESCRICAO },
};

const largura = 'mx-auto w-full max-w-[480px] px-6 md:max-w-[720px] md:px-8 lg:max-w-[64rem] lg:px-12 xl:max-w-[76rem]';
const tituloGrande = 'font-display text-[clamp(1.75rem,1.4rem+1.6vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.02em] text-balance';
/** Os dois botões lado a lado a partir de 768px; no celular, um embaixo do outro, na largura toda. */
const linhaBotoes = 'flex flex-col gap-3 md:flex-row md:[&>*]:w-auto md:[&>*]:px-8';

/** Botões da faixa de fechamento: a mesma pílula do app, com as cores do campo berinjela. */
const baseBotao =
  'inline-flex min-h-[3.25rem] w-full items-center justify-center rounded-full px-6 py-2 text-center font-semibold leading-tight transition-[background-color,transform] duration-150 active:scale-[0.98] motion-reduce:transition-none';

const PONTOS = [
  { titulo: 'Sem planilha.', texto: 'Você diz quanto tem e registra o que gasta. A conta fica com o app.' },
  { titulo: 'Para renda que muda todo mês.', texto: 'Salário, estágio, bico ou mesada: entra o que você digitar, sem precisar de salário fixo nem de banco específico.' },
  { titulo: 'Sem cadastro.', texto: 'Não tem login nem senha. Abriu, já dá para usar.' },
  { titulo: 'Seus dados ficam no seu aparelho.', texto: 'Ficam guardados no navegador, e você leva tudo num arquivo CSV quando quiser.' },
];

export default function Sobre() {
  return (
    <div className="sobre flex flex-1 flex-col">
      <header className={`${largura} flex min-h-16 items-center pt-4`}>
        <p className="font-display text-[1.25rem] font-bold text-acao">grana</p>
      </header>

      <main className="flex flex-1 flex-col">
        {/* Abertura: a conta acontece aqui mesmo (direção registrada em .impeccable/surfaces). */}
        <section aria-labelledby="sobre-titulo" className={`${largura} flex flex-col gap-8 pb-16 pt-8 lg:pb-24 lg:pt-14`}>
          <h1 id="sobre-titulo" className={tituloGrande}>
            Quanto dá para gastar hoje?
          </h1>
          <ContaDoDia />
          <div className="flex flex-col gap-3">
            <div className={linhaBotoes}>
              <Link href="/" className={botaoPrimario}>
                Abrir o app
              </Link>
              {/* <a>, não <Link>: a página carrega inteira e o app lê o ?exemplo na chegada. */}
              <a href={ROTA_EXEMPLO} className={botaoSecundario}>
                Ver com dados de exemplo
              </a>
            </div>
            <p className="text-[0.8125rem] text-texto-suave">
              Os valores acima são só um exemplo: troque pelos seus. Esta conta não é salva.
            </p>
          </div>
        </section>

        <section aria-labelledby="sobre-numero" className="bg-superficie py-16 lg:py-24">
          <div className={`${largura} grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-20`}>
            <div className="flex max-w-[60ch] flex-col gap-4">
              <h2 id="sobre-numero" className={tituloGrande}>
                Um número em vez de um extrato
              </h2>
              <p>
                Ao abrir o app, a primeira coisa que você vê é quanto ainda dá para gastar hoje. Gastou? O número cai na hora.
                O gasto de hoje sai da cota de hoje e, a partir de amanhã, é dividido pelo resto do mês.
              </p>
              <p>
                Aluguel, internet e outras contas fixas saem antes da divisão, e o que você separa para uma meta também. Então o número já conta com o que ainda vai vencer.
              </p>
            </div>
            <figure className="mx-auto flex w-full max-w-[22rem] flex-col gap-3">
              <div className="captura">
                <Captura
                  nome="inicio"
                  alt="Início do grana.app com os dados de exemplo: ainda dá para gastar hoje R$ 14,19, dos R$ 26,09 por dia. Abaixo, a régua de fôlego no limite, o botão Registrar gasto e onde mais foi o dinheiro este mês: Mercado, R$ 151,47, e Comida, R$ 135,90 de um orçamento de R$ 290,00."
                />
              </div>
              <figcaption className="text-center text-[0.8125rem] text-texto-suave">O Início, com os dados de exemplo. Comida tem um orçamento de R$ 290,00 por mês.</figcaption>
            </figure>
          </div>
        </section>

        <section aria-labelledby="sobre-regua" className={`${largura} flex flex-col gap-10 py-16 lg:py-24`}>
          <div className="flex max-w-[60ch] flex-col gap-4">
            <h2 id="sobre-regua" className={tituloGrande}>
              Até onde o dinheiro chega
            </h2>
            <p>
              A régua de fôlego vai de hoje até o fim do mês e mostra até onde o seu dinheiro chega no ritmo em que você
              costuma gastar.
            </p>
          </div>
          <ExemplosRegua />
          <p className="max-w-[60ch] text-texto-suave">
            {LEGENDA_EXEMPLOS} Apertado não é bronca: é um aviso com tempo de ajustar, e sempre vem com um próximo passo.
          </p>
        </section>

        <section aria-labelledby="sobre-para-quem" className="bg-superficie py-16 lg:py-24">
          <div className={`${largura} grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-20`}>
            <div className="flex flex-col gap-8">
              <h2 id="sobre-para-quem" className={`${tituloGrande} max-w-[22ch]`}>
                Feito para quem ganha pouco, ou ganha diferente todo mês
              </h2>
              <ul className="flex max-w-[60ch] flex-col gap-5">
                {PONTOS.map((p) => (
                  <li key={p.titulo}>
                    <strong className="font-semibold">{p.titulo}</strong> {p.texto}
                  </li>
                ))}
              </ul>
            </div>
            <figure className="mx-auto flex w-full max-w-[22rem] flex-col gap-3">
              <div className="captura">
                <Captura
                  nome="lancamentos"
                  alt="Tela Lançamentos do grana.app com os dados de exemplo: formulário para registrar um gasto ou uma entrada, com valor, descrição, categoria e data."
                />
              </div>
              <figcaption className="text-center text-[0.8125rem] text-texto-suave">Para registrar um gasto, só o valor é obrigatório.</figcaption>
            </figure>
          </div>
        </section>

        <section aria-labelledby="sobre-fim" className="campo bg-[var(--campo)] py-16 text-[var(--campo-texto)] lg:py-24">
          <div className={`${largura} flex flex-col gap-6`}>
            <h2 id="sobre-fim" className={tituloGrande}>
              Descubra o seu R$ por dia
            </h2>
            <p className="max-w-[52ch] text-[var(--campo-suave)]">
              Comece pelo quanto você tem hoje. Os gastos, você registra quando der.
            </p>
            <div className={linhaBotoes}>
              <Link
                href="/"
                className={`${baseBotao} bg-[var(--campo-acao)] text-[var(--campo-acao-texto)] hover:bg-[var(--campo-acao-hover)]`}
              >
                Abrir o app
              </Link>
              <a
                href={ROTA_EXEMPLO}
                className={`${baseBotao} border border-[var(--campo-suave)] text-[var(--campo-texto)] hover:bg-[var(--campo-secundaria)]`}
              >
                Ver com dados de exemplo
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="campo bg-[var(--campo)] text-[var(--campo-suave)]">
        <div className={`${largura} flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-[var(--campo-secundaria)] py-6 text-[0.8125rem]`}>
          <p>grana.app</p>
          <a
            href="https://github.com/matheusfelixgaldino-ai/grana.app"
            className="inline-flex min-h-11 items-center font-semibold text-[var(--campo-texto)] underline underline-offset-4"
          >
            Código no GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}

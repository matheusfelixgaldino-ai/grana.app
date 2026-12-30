import type { Metadata } from 'next';
import Link from 'next/link';
import { BotaoTema } from '@/components/BotaoTema';
import { Captura } from '@/components/sobre/Captura';
import { ContaDoDia } from '@/components/sobre/ContaDoDia';
import { ExemplosRegua, LEGENDA_EXEMPLOS } from '@/components/sobre/ExemplosRegua';
import { botaoBloco, cartaoInicio, larguraInicio } from '@/components/estilos';
import { ROTA_EXEMPLO } from '@/lib/landing/exemplo';
import './sobre.css';

const TITULO = 'grana.app: quanto dá para gastar hoje';
const DESCRICAO =
  'O grana.app tira as contas do mês do que você tem e divide pelos dias que faltam. Sai um número só: quanto dá para gastar hoje sem se apertar até o fim do mês. Sem cadastro, e os dados ficam no seu aparelho.';

/** Texto sob cada captura. */
const legenda = 'text-center text-[0.8125rem] text-texto-suave';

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

/** Cada parte é um cartão do Início, com mais respiro a partir de 1024px. */
const cartao = `${cartaoInicio} lg:p-10`;
/** Com fonte a 200% em 360px, "obrigatório" é mais largo que o cartão: o título para de crescer em 10vw. */
const tituloGrande = 'font-display text-[min(10vw,clamp(1.75rem,1.4rem+1.6vw,2.5rem))] font-bold leading-[1.1] tracking-[-0.02em] text-balance';
/** Os dois botões lado a lado a partir de 768px; no celular, um embaixo do outro, na largura toda. */
const linhaBotoes = 'flex flex-col gap-3 md:flex-row md:[&>*]:w-auto md:[&>*]:px-8';

/** A pílula do app, para os botões com as cores do cartão roxo e da faixa violeta. */
const baseBotao =
  'inline-flex min-h-[3.25rem] w-full items-center justify-center rounded-full px-6 py-2 text-center font-semibold leading-tight transition-[background-color,transform] duration-150 active:scale-[0.98] motion-reduce:transition-none';

const PONTOS = [
  { titulo: 'Sem planilha.', texto: 'Você diz quanto tem e registra o que gasta. A conta fica com o app.' },
  { titulo: 'Para renda que muda todo mês.', texto: 'Salário, estágio, bico ou mesada: entra o que você digitar, sem precisar de salário fixo nem de banco específico.' },
  { titulo: 'Sem cadastro.', texto: 'Não tem login nem senha. Abriu, já dá para usar.' },
  { titulo: 'Seus dados ficam no seu aparelho.', texto: 'Ficam guardados no navegador. Você baixa uma cópia com tudo quando quiser e restaura em outro aparelho.' },
];

const ALT_MES =
  '"Seu mês, dia a dia", com os dados de exemplo: a linha do saldo até hoje e, tracejada, a previsão até o fim do mês; embaixo, os gastos de cada dia em colunas, com a linha da média.';
const ALT_INICIO =
  'Início do grana.app no celular, com os dados de exemplo: ainda dá para gastar hoje R$ 14,19, dos R$ 26,09 por dia. Abaixo, a régua de fôlego no limite, o botão Registrar gasto e o começo de "Ainda vence este mês".';

/** Larguras exibidas (atributo `sizes`): o respiro do cartão e as margens da página saem da janela. */
const NO_CELULAR = '(max-width: 27rem) calc(100vw - 5rem), 22rem';

export default function Sobre() {
  return (
    <div className="sobre flex flex-1 flex-col">
      <header className={`${larguraInicio} flex items-center justify-between pt-1.5 lg:pt-5`}>
        <p className="font-display text-[1.375rem] leading-none font-[750] text-acao">grana</p>
        <BotaoTema />
      </header>

      <main className="flex flex-1 flex-col">
        <div className={`${larguraInicio} flex flex-col gap-4 pt-2 pb-12 lg:pt-7 lg:pb-20`}>
          {/* Abertura: a conta acontece aqui mesmo (direção registrada em .impeccable/surfaces). */}
          <section aria-labelledby="sobre-titulo" className="bloco-principal overflow-clip rounded-[26px] p-6 lg:grid lg:grid-cols-12 lg:gap-x-4 lg:p-10">
            <div className="flex flex-col gap-4 lg:col-span-7 lg:gap-6">
              <h1 id="sobre-titulo" className={`${tituloGrande} text-bloco-texto`}>
                Quanto dá para gastar hoje?
              </h1>
              <ContaDoDia />
              <div data-parte="acoes" className="flex flex-col gap-3">
                <div className={linhaBotoes}>
                  <Link href="/" className={botaoBloco}>
                    Abrir o app
                  </Link>
                  {/* <a>, não <Link>: a página carrega inteira e o app lê o ?exemplo na chegada. */}
                  <a href={ROTA_EXEMPLO} className={`${baseBotao} border border-bloco-texto-suave text-bloco-texto hover:bg-bloco-trilho`}>
                    Ver com dados de exemplo
                  </a>
                </div>
                <p className="text-[0.8125rem] text-bloco-texto-suave">
                  Os valores acima são só um exemplo: troque pelos seus. Esta conta não é salva.
                </p>
              </div>
            </div>
            {/* overflow-clip, e não hidden, no cartão: hidden ainda rola por dentro quando algo cortado recebe a rolagem.
                Entra por baixo: a borda do cartão a corta, também quando o texto cresce (as últimas 5rem ficam sempre de fora). */}
            <div className="relative hidden lg:col-span-5 lg:block">
              <div className="captura captura-cortada absolute right-0 w-[300px] border-bloco-texto-suave/40" style={{ top: 'max(0px, calc(100% + 2.5rem - 570px))' }}>
                <Captura nome="inicio-celular" alt={ALT_INICIO} tamanhos="300px" />
              </div>
            </div>
          </section>

          <section aria-labelledby="sobre-numero" className={`${cartao} flex flex-col gap-8 lg:gap-10`}>
            <div className="flex flex-col gap-4">
              <h2 id="sobre-numero" className={tituloGrande}>
                Um número em vez de um extrato
              </h2>
              <div className="grid max-w-[60ch] gap-4 lg:max-w-none lg:grid-cols-2 lg:gap-10">
                <p>
                  Ao abrir o app, a primeira coisa que você vê é quanto ainda dá para gastar hoje. Gastou? O número cai na hora.
                  O gasto de hoje sai da cota de hoje e, a partir de amanhã, é dividido pelo resto do mês.
                </p>
                <p>
                  Aluguel, internet e outras contas fixas saem antes da divisão, e o que você separa para uma meta também. Então o número já conta com o que ainda vai vencer.
                </p>
              </div>
            </div>
            <figure className="mx-auto flex w-full max-w-[22rem] flex-col gap-3 lg:max-w-none">
              <div className="captura lg:hidden">
                <Captura nome="inicio-celular" alt={ALT_INICIO} tamanhos={NO_CELULAR} />
              </div>
              <div className="captura hidden lg:block">
                <Captura
                  nome="inicio-computador"
                  alt={'Início do grana.app no computador, com os dados de exemplo: ainda dá para gastar hoje R$ 14,19, dos R$ 26,09 por dia, com a régua de fôlego no limite. Ao lado, "Ainda vence este mês", com Streaming e Academia, e "Onde mais foi este mês": Mercado, Comida e Transporte.'}
                  tamanhos="(min-width: 1200px) 1056px, calc(100vw - 9rem)"
                />
              </div>
              <figcaption className={legenda}>O Início, com os dados de exemplo.</figcaption>
            </figure>
          </section>

          <div className="flex flex-col gap-4 lg:grid lg:grid-cols-12">
            <section aria-labelledby="sobre-mes" className={`${cartao} flex flex-col gap-8 lg:col-span-7`}>
              <div className="flex max-w-[60ch] flex-col gap-4">
                <h2 id="sobre-mes" className={tituloGrande}>
                  Veja como o mês vai terminar
                </h2>
                <p>O gráfico mostra o saldo e os gastos de cada dia, a sua média e uma previsão para o fim do mês.</p>
              </div>
              <figure className="mx-auto flex w-full max-w-[22rem] flex-col gap-3 lg:mt-auto lg:max-w-none">
                <div className="captura lg:hidden">
                  <Captura nome="mes-celular" alt={ALT_MES} tamanhos={NO_CELULAR} />
                </div>
                <div className="captura hidden lg:block">
                  <Captura nome="mes-computador" alt={ALT_MES} tamanhos="(min-width: 1200px) 576px, calc(58vw - 8rem)" />
                </div>
                <figcaption className={legenda}>“Seu mês, dia a dia”, no Início, com os dados de exemplo.</figcaption>
              </figure>
            </section>

            <section aria-labelledby="sobre-lancar" className={`${cartao} flex flex-col gap-8 pb-0 lg:col-span-5 lg:pb-0`}>
              <div className="flex max-w-[60ch] flex-col gap-4">
                <h2 id="sobre-lancar" className={tituloGrande}>
                  Só o valor é obrigatório
                </h2>
                <p>Digite quanto gastou e salve. Descrição e categoria ajudam depois, mas são opcionais.</p>
              </div>
              {/* A captura não conta na altura: quem manda é o cartão ao lado, e a borda de baixo a corta. */}
              <div className="captura captura-cortada relative mx-auto aspect-[5/6] w-full max-w-[22rem] lg:mt-auto lg:aspect-auto lg:max-h-[600px] lg:min-h-[320px] lg:max-w-[300px] lg:flex-1">
                <div className="absolute inset-x-0 top-0">
                  <Captura
                    nome="lancamentos-celular"
                    alt="Tela Lançamentos do grana.app no celular: a escolha entre Gasto e Entrada, o campo Valor em destaque e, embaixo, a descrição e as categorias."
                    tamanhos="(min-width: 64rem) 300px, (max-width: 27rem) calc(100vw - 5rem), 22rem"
                  />
                </div>
              </div>
            </section>
          </div>

          <section aria-labelledby="sobre-regua" className={`${cartao} flex flex-col gap-8 lg:gap-10`}>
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

          <section aria-labelledby="sobre-para-quem" className={`${cartao} grid gap-8 lg:grid-cols-12 lg:gap-x-4`}>
            <h2 id="sobre-para-quem" className={`${tituloGrande} lg:col-span-5 lg:pr-6`}>
              Feito para quem ganha pouco, ou ganha diferente todo mês
            </h2>
            <ul className="grid gap-6 lg:col-span-7 lg:grid-cols-2 lg:gap-x-10 lg:gap-y-8">
              {PONTOS.map((p) => (
                <li key={p.titulo} className="flex max-w-[60ch] flex-col gap-1">
                  <strong className="font-semibold">{p.titulo}</strong>
                  <span>{p.texto}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section aria-labelledby="sobre-fim" className="campo bg-[var(--campo)] py-16 text-[var(--campo-texto)] lg:py-24">
          <div className={`${larguraInicio} flex flex-col gap-6`}>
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
        <div className={`${larguraInicio} flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-[var(--campo-secundaria)] py-6 text-[0.8125rem]`}>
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

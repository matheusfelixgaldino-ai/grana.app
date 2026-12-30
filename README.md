# grana.app

[![CI](https://github.com/matheusfelixgaldino-ai/grana.app/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/matheusfelixgaldino-ai/grana.app/actions/workflows/ci.yml)

**Quanto você pode gastar hoje, e quantos dias de fôlego isso compra.**

- **Abrir o app:** [grana-app-chi.vercel.app](https://grana-app-chi.vercel.app). Os dados ficam no seu navegador; nada vai para um servidor.
- **Conhecer antes:** [grana-app-chi.vercel.app/sobre](https://grana-app-chi.vercel.app/sobre), com a conta do R$ por dia feita na própria página.

O grana.app não começa por categorias nem por gráficos de gasto. Ele começa pelo tempo: quanto sobra por dia até o fim do mês. Foi feito para quem tem entre 18 e 28 anos, ganha pouco ou de forma irregular e prefere não abrir o app do banco: uma resposta rápida, sem planilha e sem bronca.

<img src="docs/prints/readme/inicio-computador.png" width="100%" alt="Início no computador: ainda dá para gastar hoje R$ 14,19, dos R$ 26,09 por dia, com a régua de fôlego no limite e o botão Registrar gasto. Ao lado, Ainda vence este mês, com Streaming e Academia, e Onde mais foi este mês, com Mercado, Comida e Transporte.">

| Início | Seu mês, dia a dia | Orçamento de uma categoria | Metas de economia | Apresentação |
|---|---|---|---|---|
| <img src="docs/prints/readme/inicio.png" width="160" alt="Início no celular: ainda dá para gastar hoje R$ 14,19, dos R$ 26,09 por dia, a régua de fôlego no limite, o botão Registrar gasto e o começo de Ainda vence este mês, com Streaming, R$ 21,90."> | <img src="docs/prints/readme/mes.png" width="160" alt="Seu mês, dia a dia: hoje gastou R$ 11,90 e o saldo é R$ 543,55. A linha do saldo segue tracejada até o fim do mês, como previsão; embaixo, os gastos de cada dia em colunas e a linha da média."> | <img src="docs/prints/readme/orcamento.png" width="160" alt="Comida em dezembro: R$ 135,90 de R$ 290,00, com a barra contra o tempo do mês e a frase Sobram R$ 154,10 para 17 dias. Embaixo, o histórico de gastos em Comida."> | <img src="docs/prints/readme/metas.png" width="160" alt="Ainda vence este mês com duas contas fixas, Streaming e Academia, e duas metas, Guardar para Viagem e Guardar para Reserva, cada uma com Pular este mês e Marcar como guardado. Embaixo, o começo de Onde mais foi este mês."> | <img src="docs/prints/readme/sobre.png" width="160" alt="Apresentação: Quanto dá para gastar hoje? Tenho R$ 1.200,00 hoje e R$ 350,00 de contas para pagar até o fim do mês; você pode gastar hoje R$ 50,00 por dia. Embaixo, Abrir o app e Ver com dados de exemplo."> |

Telas com os dados de exemplo num dia 15 de dezembro: a de cima em 1280px, as outras em 390px. Todas têm versão clara e escura; as outras larguras estão nos [prints do redesign](#status).

---

## Os dois recursos centrais

### 💸 R$ por dia

É o número principal do app, o primeiro que você vê ao abrir.

```
disponível            = saldo − contas fixas a pagar (do mês e atrasadas) − gastos agendados para este mês
                        − metas ainda não guardadas nem puladas no mês
cota do dia           = (disponível + gastos de hoje) ÷ dias restantes do mês
ainda dá para gastar  = cota do dia − gastos de hoje
```

> Você pode gastar hoje
> **R$ 87,40** /dia

Um gasto de hoje sai inteiro da cota de hoje (gastou R$ 50 de uma cota de R$ 86,96? Ainda dá para gastar R$ 36,96), e a partir de amanhã é diluído no resto do mês. Se passar da cota, o app mostra quanto passou. Se as contas do mês passarem do saldo, o número passa a mostrar quanto falta para fechar o mês ("Faltam R$ 100,00 para fechar o mês"), e assim o aviso não depende só da cor.

**Conta não paga não some na virada do mês.** Cada conta fixa vale uma vez por mês, desde o mês em que foi criada, até ser paga. Com R$ 1.000,00 e um aluguel de R$ 600,00 que venceu em 30/12 sem ser pago, em 01/01 há dois aluguéis a pagar, e o app diz que faltam R$ 200,00. Pagar quita o mês da linha tocada. Se o dinheiro já não estava no saldo, "Já tinha saído do saldo" quita sem descontar de novo.

**Data futura só mexe no saldo no dia.** Com R$ 1.000,00 em 10/12 e um gasto de R$ 300,00 marcado para 20/12, o saldo continua R$ 1.000,00, mas os R$ 300,00 já ficam reservados: o app mostra R$ 31,81 por dia, e não R$ 45,45. No dia 20 o valor sai do saldo sem contar como gasto de hoje. Uma entrada futura só conta quando chega.

### 🌬️ Régua de fôlego

É uma linha do tempo que vai de **hoje** até o **fim do mês** e mostra até onde o seu dinheiro chega no ritmo de gasto atual.

```
ritmo diário           = gastos variáveis dos últimos 30 dias ÷ dias com dados (até 30)
dias que o saldo cobre = disponível ÷ ritmo diário
cobertura              = dias que o saldo cobre ÷ dias restantes do mês
```

```
hoje                                            31/12
●━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━│━━▶  Folgado    +6 dias de sobra
●━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━│     No limite  chega no fim do mês, sem sobra
●━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╱╱╱╱╱╱╱╱╱│     Apertado   faltam 4 dias
```

| Estado | Cobertura | O que significa | Como aparece |
|---|---|---|---|
| **Folgado** | ≥ 110% | No ritmo atual, o dinheiro passa do fim do mês | Ícone de vento + "Folgado" + menta |
| **No limite** | 90% a 110% | O dinheiro chega ao fim do mês, mas com pouca ou nenhuma sobra | Ícone de medidor + "No limite" + âmbar |
| **Apertado** | < 90% | O dinheiro acaba antes do fim do mês | Ícone de alerta + "Apertado" + coral + trecho hachurado |

Os dias com dados contam desde o saldo informado ou o lançamento mais antigo: quem começou há 3 dias tem o ritmo dividido por 3, e o app avisa que é uma estimativa até completar mais de 7 dias.

Os limiares (110% e 90%) e a janela de 30 dias ficam em constantes configuráveis, cobertas por testes.

Nenhum estado depende só da cor: cada um tem ícone, rótulo em texto e, no apertado, um padrão hachurado no trecho descoberto. Para leitores de tela, a régua é um `meter` com descrição em frase ("Seu dinheiro cobre 22 de 26 dias. Apertado: faltam 4 dias."). Todo "apertado" vem com um próximo passo, como "Ver onde ajustar".

---

## Design

A direção visual se chama **Fôlego**: paleta "Fôlego Elétrico" (violeta para marca e ação; menta, âmbar e coral para os estados); coral no lugar do vermelho; títulos e número principal em **Bricolage Grotesque** e o resto em **Figtree**. Contraste WCAG AA verificado nos temas claro e escuro.

- [PRODUCT.md](PRODUCT.md): usuários, propósito, mecânica dos recursos e princípios.
- [DESIGN.md](DESIGN.md): tokens, tipografia, componentes e regras visuais.
- [.impeccable/design.json](.impeccable/design.json): escalas tonais, movimento e snippets de componentes.

## Stack

PWA mobile-first em Next.js 16 (App Router), React 19 e TypeScript, com Tailwind 4 lendo os tokens do DESIGN.md e Zustand guardando os dados no `localStorage` do navegador. Testes com Vitest e Testing Library (unidade e componentes) e Playwright com axe (navegador). Publicado na Vercel. O porquê da escolha está no [PRODUCT.md](PRODUCT.md#stack).

## Entrada de dados (v1)

- **Dados de exemplo**: na primeira tela, "Ver com dados de exemplo" abre o app com um mês realista (no limite, ~95% de cobertura). Uma faixa no topo avisa e "Começar com meus dados" apaga tudo.
- **Lançamento manual**: saldo, gastos, entradas e contas fixas. O saldo pode ser zero ou negativo (com o sinal ou a caixa "Estou no negativo"); os outros valores são sempre maiores que zero.
- **Cópia de segurança** (Ajustes): um arquivo `grana-copia-AAAA-MM-DD.json` com tudo (saldo, contas, metas, lançamentos, categorias e orçamentos), para trocar de aparelho ou recuperar os dados. Antes de restaurar, o app confere o arquivo inteiro e mostra o que há nele ao lado do que há no aparelho; restaurar substitui tudo, sem juntar, e dá para desfazer. O arquivo mostra seus gastos: guarde num lugar seguro.
- **CSV** (Ajustes › Planilha): só os lançamentos, para abrir numa planilha ou trazer um histórico. Não é uma cópia de segurança.
  - Formato: cabeçalho `data;tipo;descricao;valor;categoria` (a coluna `categoria` é opcional: arquivos antigos sem ela entram com os gastos em "Outros"); separador `;` (na importação, `,` também vale); datas `AAAA-MM-DD` ou `DD/MM/AAAA`; tipo `gasto` ou `entrada`; valor `1234,56` (aceita `1.234,56`). A exportação sai em UTF-8 com BOM, para abrir certo no Excel, e com o nome `grana-AAAA-MM-DD.csv`.
  - Antes de gravar, a importação mostra quantas linhas estão prontas, quais têm erro (com o número da linha) e quantas já existem (mesma data, tipo, valor e descrição; duas compras iguais no mesmo dia continuam sendo duas). Arquivos acima de 2 MB são recusados; arquivos salvos pelo Excel em Windows-1252 também são lidos.
  - Importar nunca mexe no saldo, nem com datas futuras: o que vem do arquivo entra como histórico (alimenta o ritmo), porque o saldo que você informou já reflete esses gastos e entradas. Se o saldo mudou, atualize em Ajustes.
  - Categoria pelo nome, sem diferenciar maiúsculas e acentos (`saude` casa com Saúde). Um nome que não existe cria a categoria; no máximo 20 por importação, e o resto entra em "Outros". A revisão mostra as categorias novas antes de gravar.
  - Saldo, contas fixas, orçamentos e metas não vão no CSV: vão na cópia de segurança. O dinheiro guardado para uma meta sai como gasto comum, sem categoria, como o pagamento de conta fixa.
  - Ao exportar, os pagamentos de contas fixas saem como **gastos comuns**: o CSV não guarda o vínculo com a conta fixa. Ao reimportar, não marcam a conta como paga no mês e passam a entrar no ritmo de gastos (como qualquer gasto variável).

### Onde os dados ficam

No `localStorage` do navegador, sem servidor. Se não der para salvar, um aviso fica no topo até salvar. Com o app aberto em duas abas, o que você registra em uma aparece na outra, e os lançamentos das duas ficam.

## Ideias futuras

- **Open Finance**: conectar contas bancárias para preencher o saldo e os gastos automaticamente. Não faz parte da v1.

## Como usei IA

Fiz este projeto com o Claude Code, e a maior parte do código foi escrita com ele. Por isso, muitos commits trazem o Claude como coautor.

**O que ficou comigo:** escolher o problema e o público, decidir o que entra em cada versão, escolher a direção visual, revisar os PRs e fazer cada merge.

**Como trabalhei:** cada etapa começou com um pedido escrito, com regras, limites e critérios de pronto. Cada uma virou um PR, com testes automáticos e prints de antes e depois.

**Um exemplo:** numa análise que pedi à IA, apareceu um erro. Uma conta fixa não paga sumia na virada do mês, e o app mostrava R$ 12,90 por dia quando, na verdade, faltavam R$ 200,00. Priorizei a correção e aprovei a regra nova: cada conta vale uma vez por mês, até ser paga. A correção está no [PR #30](https://github.com/matheusfelixgaldino-ai/grana.app/pull/30), com testes para esse caso.

## Status

- **Fase 1 (MVP), concluída:** R$ por dia, régua de fôlego, lançamentos, contas fixas, CSV e dados de exemplo.
- **Fase 2 (layout responsivo), concluída:** barra inferior no celular, trilho lateral em 1024px e lateral com a marca em 1440px; duas colunas a partir de 1024px, com o número do dia e a régua sempre na coluna da esquerda. Prints antes e depois em `docs/prints/fase-2/`.
- **Fase 3 (categorias), concluída:** 8 categorias editáveis com ícone e cor; categoria escolhida numa fileira no registro, sugerida pela descrição; "Onde mais foi este mês" no Início; CSV com a coluna `categoria`. Prints antes e depois em `docs/prints/fase-3/`.
- **Fases 4 e 5 (orçamentos e metas), concluídas:** orçamento opcional por categoria, comparado com quanto do mês já passou, sem mudar o R$ por dia; metas de economia que saem antes do R$ por dia como uma conta fixa, com "Marcar como guardado" e "Pular este mês". A meta nunca leva mais do que sobra depois das contas, e guardar acima disso pede confirmação, com Desfazer. Prints em `docs/prints/fase-4/`.
- **Apresentação (`/sobre`), concluída:** a página para quem ainda não usa, com a conta do R$ por dia, capturas reais do app e os três estados da régua. Prints de antes do redesign em `docs/prints/landing/`.
- **v1 fechada em 23/12/2026.** Prints de todas as telas, antes do redesign, em `docs/prints/v1/`. O que fica para depois está nas [issues abertas](https://github.com/matheusfelixgaldino-ai/grana.app/issues).
- **Redesign, concluído em 28/12/2026:** paleta "Fôlego Elétrico", telas em blocos, gráficos do saldo e dos gastos, animações e tema claro ou escuro à escolha, no app e na apresentação. Prints de antes e depois de cada etapa: [cores](docs/prints/visual-1-cores/), [Início](docs/prints/visual-2-inicio/), [gráficos](docs/prints/visual-3-graficos/), [movimento](docs/prints/visual-4-movimento/), [Lançamentos](docs/prints/visual-5-lancamentos/), [Ajustes](docs/prints/visual-6-ajustes/) e [apresentação](docs/prints/visual-7-sobre/).

Produção: [grana-app-chi.vercel.app](https://grana-app-chi.vercel.app), publicada pela Vercel a cada merge no `main`. Cada PR ganha uma prévia, com o link comentado no PR pelo robô da Vercel.

Os planos de cada fase ficam em `docs/superpowers/plans/`.

Para rodar (Prompt de Comando, macOS ou Linux):

```
npm install
npm run dev
```

Testes:

```
npm test
npx playwright install chromium
npm run test:e2e
```

`npm test` roda os testes de unidade e de componente (Vitest). `npm run test:e2e` gera o build e roda no Chromium os testes de navegação por breakpoint, de layout, de zoom e fonte grande, e o axe em todas as telas.

Para rodar só uma parte dos testes, passe o caminho depois de `--`: `npm test -- tests/lib`. No Windows, prefira `npm test` a `npx vitest`: com a pasta aberta como `c:\` (minúscula, comum no terminal do VS Code), `npx vitest` falha com "failed to find the current suite" ([issue #2](docs/issues/flaky-vitest-current-suite.md)).

Outras verificações, as mesmas do CI (Linux e Windows):

```
npm run lint
npm run tipos
npm run test:repetir
```

`npm run test:repetir` roda a suíte 20 vezes seguidas e conta as falhas; `npm run test:repetir -- 5` roda 5.

Para gerar os prints de todas as telas (390, 1024 e 1440px, claro e escuro), numa pasta à sua escolha, e as imagens do README:

```
npx cross-env PRINTS_DIR=docs/prints/telas npm run prints
npx cross-env README_PRINTS=1 npm run prints:readme
```

## Apresentação (`/sobre`)

A página `/sobre` apresenta o grana.app para quem ainda não usa: a conta do R$ por dia feita na própria página, no mesmo cartão roxo do Início, capturas reais do app com os dados de exemplo (no tema em uso) e os três estados da régua. O tema escolhido nela vale também no app. "Abrir o app" leva a `/`; "Ver com dados de exemplo" leva a `/?exemplo`, que carrega o demo só se ainda não houver dados neste navegador. Com o exemplo já aberto, recarrega o exemplo com a data de hoje se a pessoa não lançou nem mudou nada nele; se lançou ou mudou, só abre o app. Ao sair do exemplo, quem lançou ou mudou algo nele escolhe entre levar isso e começar do zero. A apresentação fica no grupo de rotas `src/app/(site)` e não mostra a navegação do app; as telas do app ficam em `src/app/(app)` (toda rota nova do app entra nesse grupo).

Para rodar os testes e2e com outro checkout usando a porta 3200, troque a porta:

```
npx cross-env PORTA_E2E=3300 npm run test:e2e
```

Para regerar as capturas do app usadas na apresentação (`public/sobre/`) e a imagem de compartilhamento (`src/app/(site)/sobre/opengraph-image.png`), e depois os prints da página:

```
npx cross-env CAPTURAS=1 npm run capturas:sobre
npx cross-env PRINTS_DIR=docs/prints/sobre npm run prints:sobre
```

As capturas saem nos dois temas, sem a faixa "Você está vendo dados de exemplo". Se o tamanho de alguma mudar, atualize-o em `src/components/sobre/Captura.tsx` (um teste confere). Para ver uma captura nova no navegador depois de já ter aberto a página, limpe antes o cache de imagens com `npx rimraf .next/cache/images`.

Os ícones do app (`public/icons/` e `src/app/icon.png`) saem de `node scripts/gerar-icones.mjs`.

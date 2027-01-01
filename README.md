# grana.app

[![CI](https://github.com/matheusfelixgaldino-ai/grana.app/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/matheusfelixgaldino-ai/grana.app/actions/workflows/ci.yml)

**Quanto você pode gastar hoje, e quantos dias de fôlego isso compra.**

Um app de finanças pessoais para quem tem entre 18 e 28 anos e ganha pouco ou de forma irregular. Em vez de começar por categorias e gráficos, ele responde primeiro a uma pergunta: quanto dá para gastar hoje sem se apertar até o fim do mês.

### [▶ Testar com dados de exemplo](https://grana-app-chi.vercel.app/?exemplo) · [Conhecer o projeto](https://grana-app-chi.vercel.app/sobre)

Sem cadastro. Os dados ficam só no seu navegador.

<img src="docs/prints/readme/inicio-computador.png" width="100%" alt="Início no computador: ainda dá para gastar hoje R$ 14,19, dos R$ 26,09 por dia, com a régua de fôlego no limite e o botão Registrar gasto. Ao lado, Ainda vence este mês, com Streaming e Academia, e Onde mais foi este mês, com Mercado, Comida e Transporte.">

| Início | Seu mês, dia a dia | Orçamento de uma categoria | Metas de economia | Apresentação |
|---|---|---|---|---|
| <img src="docs/prints/readme/inicio.png" width="160" alt="Início no celular: ainda dá para gastar hoje R$ 14,19, dos R$ 26,09 por dia, a régua de fôlego no limite, o botão Registrar gasto e o começo de Ainda vence este mês, com Streaming, R$ 21,90."> | <img src="docs/prints/readme/mes.png" width="160" alt="Seu mês, dia a dia: hoje gastou R$ 11,90 e o saldo é R$ 543,55. A linha do saldo segue tracejada até o fim do mês, como previsão; embaixo, os gastos de cada dia em colunas e a linha da média."> | <img src="docs/prints/readme/orcamento.png" width="160" alt="Comida em dezembro: R$ 135,90 de R$ 290,00, com a barra contra o tempo do mês e a frase Sobram R$ 154,10 para 17 dias. Embaixo, o histórico de gastos em Comida."> | <img src="docs/prints/readme/metas.png" width="160" alt="Ainda vence este mês com duas contas fixas, Streaming e Academia, e duas metas, Guardar para Viagem e Guardar para Reserva, cada uma com Pular este mês e Marcar como guardado. Embaixo, o começo de Onde mais foi este mês."> | <img src="docs/prints/readme/sobre.png" width="160" alt="Apresentação: Quanto dá para gastar hoje? Tenho R$ 1.200,00 hoje e R$ 350,00 de contas para pagar até o fim do mês; você pode gastar hoje R$ 50,00 por dia. Embaixo, Abrir o app e Ver com dados de exemplo."> |

<sub>Telas com dados de exemplo, num dia 15 de dezembro. O app também tem tema escuro.</sub>

## O que ele faz

- **R$ por dia:** desconta as contas a pagar, os gastos agendados e as metas, e divide o que sobra pelos dias que faltam no mês.
- **Régua de fôlego:** mostra até que dia o dinheiro chega no ritmo atual de gastos.
- **Registro rápido:** dois toques, fora o valor. O aviso de salvo já traz o novo número do dia.
- **Contas fixas, orçamentos e metas:** a conta não paga continua aparecendo na virada do mês, até ser quitada.
- **Dados da pessoa:** cópia de segurança completa e importação e exportação em CSV, sem servidor.

## Como a conta funciona

```
disponível   = saldo − contas a pagar − gastos agendados − metas do mês
cota do dia  = (disponível + gastos de hoje) ÷ dias que faltam no mês
```

Com R$ 1.200,00 de saldo, R$ 350,00 de contas e 17 dias pela frente, dá para gastar **R$ 50,00 por dia**.

A régua compara os dias que o dinheiro cobre com os dias que faltam:

| Estado | Cobertura | Significado |
|---|---|---|
| **Folgado** | 110% ou mais | O dinheiro passa do fim do mês |
| **No limite** | de 90% a 110% | Chega ao fim do mês com pouca ou nenhuma sobra |
| **Apertado** | menos de 90% | Acaba antes do fim do mês |

As regras completas, com os casos difíceis, estão em [docs/calculo.md](docs/calculo.md).

## Desafios técnicos

- **Uma regra só para o saldo.** Conta atrasada, gasto com data futura e lançamento corrigido mudam o número de formas diferentes. A decisão fica em [`saldo.ts`](src/lib/folego/saldo.ts), usada pelo saldo, pelo valor reservado e pelo gráfico, para as telas não se contradizerem. Os valores são guardados em centavos inteiros, para evitar erro de arredondamento.
- **Duas abas abertas.** Antes, a última aba a salvar apagava o que a outra tinha feito. Agora, cada aba lê a versão mais recente antes de mudar algo ([PR #32](https://github.com/matheusfelixgaldino-ai/grana.app/pull/32)).
- **Falha ao salvar.** Se o navegador não conseguir gravar, a mudança continua na tela, e um aviso fica visível até dar certo. O app nunca diz "salvo" sem ter salvado.
- **Um teste que falhava "às vezes".** No Windows, a suíte quebrava sem motivo aparente. A causa era a letra do drive: `c:\` e `C:\` faziam o Node carregar duas cópias do Vitest. A [investigação está documentada](docs/issues/flaky-vitest-current-suite.md).

## Qualidade

- **Mais de 1.000 testes** de unidade e de componente (Vitest e Testing Library), que rodam a cada PR no Linux e no Windows, junto com lint, tipos e build.
- **Mais de 500 testes de navegador** (Playwright), executados localmente antes de cada PR: fluxos, layout em várias larguras e fonte a 200%. Levá-los para o CI é a [issue #37](https://github.com/matheusfelixgaldino-ai/grana.app/issues/37).
- **Acessibilidade:** meta WCAG 2.2 AA, com verificação automática do axe nos dois temas. Nenhum estado depende só da cor, e o uso pelo teclado também é testado.

## Tecnologias

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 e Zustand, com publicação na Vercel. É um PWA: dá para instalar na tela inicial do celular ou no computador.

## Rodar no seu computador

Precisa do Node 24.

```
npm install
npm run dev
```

Depois, abra `http://localhost:3000`. Para os testes, use `npm test`. Os outros comandos estão em [docs/desenvolvimento.md](docs/desenvolvimento.md).

## Como usei IA

Fiz este projeto com o Claude Code, e a maior parte do código foi escrita com ele. Por isso, muitos commits trazem o Claude como coautor.

**O que ficou comigo:** escolher o problema e o público, decidir o que entra em cada versão, escolher a direção visual, revisar os PRs e fazer cada merge.

**Como trabalhei:** cada etapa começou com um pedido escrito, com regras, limites e critérios de pronto. Cada uma virou um PR, com testes automáticos e prints de antes e depois.

**Um exemplo:** numa análise que pedi à IA, apareceu um erro. Uma conta fixa não paga sumia na virada do mês, e o app mostrava R$ 12,90 por dia quando, na verdade, faltavam R$ 200,00. Priorizei a correção e aprovei a regra nova: cada conta vale uma vez por mês, até ser paga. A correção está no [PR #30](https://github.com/matheusfelixgaldino-ai/grana.app/pull/30), com testes para esse caso.

## O que aprendi

Aprendi sobre usabilidade em um dashboard: como inserir cada elemento na tela e por que isso é importante na estrutura geral do HTML. Na parte gráfica, aprendi a aplicar as skills do Claude Code e vi como as diferentes formas de usá-las podem mudar o visual de um app.

## Limites e próximos passos

A primeira versão está completa e no ar. O que ela ainda não faz:

- calcular até o próximo recebimento, em vez do fim do mês ([#34](https://github.com/matheusfelixgaldino-ai/grana.app/issues/34));
- abrir sem internet ([#35](https://github.com/matheusfelixgaldino-ai/grana.app/issues/35));
- garantir o funcionamento no Safari e no iPhone, que ainda não foram testados ([#36](https://github.com/matheusfelixgaldino-ai/grana.app/issues/36));
- sincronizar entre aparelhos: os dados ficam só no navegador em que foram registrados.

O resto está nas [issues abertas](https://github.com/matheusfelixgaldino-ai/grana.app/issues).

## Documentação

| Documento | O que tem |
|---|---|
| [PRODUCT.md](PRODUCT.md) | Público, propósito e regras do produto |
| [DESIGN.md](DESIGN.md) | Cores, tipografia, componentes e regras visuais |
| [docs/calculo.md](docs/calculo.md) | Fórmulas e casos difíceis |
| [docs/dados.md](docs/dados.md) | Onde os dados ficam, cópia de segurança e CSV |
| [docs/desenvolvimento.md](docs/desenvolvimento.md) | Comandos, testes, prints e publicação |
| [docs/historico.md](docs/historico.md) | O que cada etapa entregou, com prints de antes e depois |

## Licença

O código está sob a [licença MIT](LICENSE): qualquer pessoa pode usar, copiar e modificar, desde que mantenha o aviso com o nome do autor.

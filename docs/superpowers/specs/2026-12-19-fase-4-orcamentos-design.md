# Fase 4: orçamentos por categoria (design)

**Status:** aprovado em 20/12/2026: opção A; o R$ por dia não muda; "Indo rápido" com 50% e 15 pontos; coral só em "Passou do orçamento". As fases 4 e 5 vão juntas (ver "Fase 5: metas de economia" no fim).

## Intenção

A Fase 3 mostra onde o dinheiro mais foi. Esta fase deixa a pessoa dizer **quanto quer gastar** numa categoria por mês e saber, a tempo de mudar alguma coisa, se está indo rápido demais. É para quem quer: quem nunca criar um orçamento não vê nada diferente no app.

## Metas

- Um valor mensal opcional por categoria, criado com um campo só.
- O progresso compara o gasto com **quanto do mês já passou**.
- O número do dia e a régua continuam sendo a primeira resposta.

## Não metas

- Sobra que passa para o mês seguinte, orçamento semanal, orçamento total do mês e histórico de orçamentos.
- Notificações.
- Orçamento no CSV: o arquivo guarda lançamentos. Quem troca de aparelho refaz os orçamentos (issue #14).
- Guardar dinheiro (Fase 5, metas).

## Antimetas (falha mesmo se funcionar)

- A pessoa lê um orçamento como permissão para gastar dinheiro que ela não tem.
- Um orçamento estourado parece "você está sem dinheiro" quando a régua diz Folgado.
- Uma compra grande e normal no começo do mês vira alerta.
- O Início vira painel de controle.

## 1. Tempo é a unidade

O progresso tem duas medidas lado a lado: **quanto do orçamento foi** e **quanto do mês passou**, contando hoje. O estado nasce da diferença entre elas.

Exemplo em 19/12 (61% do mês), com orçamento de R$ 200,00 em Comida:

| Gasto | Do orçamento | Leitura |
|---|---|---|
| R$ 142,40 | 71% | Sem aviso: 10 pontos à frente do mês, dentro da folga |
| R$ 168,00 | 84% | **Indo rápido**: 23 pontos à frente |
| R$ 208,30 | 104% | **Passou do orçamento** |

Em 29/12 (94% do mês), os mesmos R$ 168,00 não geram aviso nenhum. Um limiar fixo, como "avise em 80%", avisaria à toa no fim do mês e tarde demais no começo.

**Regras** (constantes configuráveis e testadas, como as da régua):

| Estado | Condição |
|---|---|
| Sem aviso | o resto |
| Indo rápido | não passou, já usou **50% ou mais** do orçamento e está **15 pontos ou mais** à frente do mês |
| Passou do orçamento | gasto maior que o orçamento |

Os 50% existem por causa de gastos concentrados: uma compra de mercado no dia 2 não pode virar alerta.

**A frase fala em dias, não em porcentagem:** "Sobram R$ 57,60 para 13 dias". Não mostramos "R$ 4,43 por dia" por categoria, porque "R$ por dia" é o nome do número principal.

**Por que não uma projeção** ("nesse ritmo, acaba dia 24"): funciona para o gasto total, que se espalha pelos dias, mas não para Mercado, que são três compras no mês. A previsão erraria justamente nas categorias em que mais se põe orçamento.

## 2. Orçamento e R$ por dia

**Recomendação: o orçamento não muda o R$ por dia nem a régua.**

1. O R$ por dia responde "quanto dinheiro existe por dia". Orçamento é intenção: criar um não tira dinheiro da conta.
2. Ele é parcial. Quem põe orçamento só em Comida não disse nada sobre o resto, e descontar daria um número errado.
3. Para renda irregular, o número precisa reagir a uma coisa só: o dinheiro que entrou e saiu.
4. A Fase 5 (metas) **vai** mudar o número, e com razão: lá a pessoa separa dinheiro de verdade.

**O risco que isso deixa:** sobrar R$ 57,60 no orçamento de Comida quando só existem R$ 20,00 até o fim do mês. Nesse caso a frase muda, para o orçamento nunca parecer permissão: "Sobram R$ 57,60 no orçamento, mas você tem R$ 20,00 até o fim do mês."

**Alternativa descartada:** reservar o que falta de cada orçamento antes de dividir por dia (método dos envelopes). Funciona para quem orça tudo e tem renda fixa; aqui, criar um orçamento derrubaria o número do dia sem nada ter sido gasto.

## 3. Onde aparece (em aberto: A ou B)

Desenhos em 19/12. Os colchetes marcam o lugar dos ícones, que são Lucide.

### Opção A: dentro do que já existe (recomendada)

- **Início:** a categoria com orçamento troca a linha "31% dos gastos" pelo orçamento. **Só texto, sem barra**, como manda a regra da Fase 3.
- **Detalhe:** tocar na categoria abre o histórico filtrado, como hoje, agora com um cartão no topo: barra, traço de hoje e frase. É aí que se cria e se muda o orçamento.
- **Ajustes › Categorias:** o formulário ganha o campo "Orçamento por mês (opcional)". É o caminho para categorias sem gasto no mês.

```
 celular (390): Início, abaixo da dobra     celular (390): ao tocar em Comida
┌────────────────────────────────┐        ┌────────────────────────────────┐
│ Onde mais foi este mês         │        │ Comida em dezembro             │
│ Sem contar as contas fixas.    │        │ ┌────────────────────────────┐ │
│ ┌────────────────────────────┐ │        │ │ R$ 142,40 de R$ 200,00     │ │
│ │ [m] Mercado      R$ 156,47 │ │        │ │               hoje         │ │
│ │     34% dos gastos         │ │        │ │ ███████████████┃██░░░░░░░░ │ │
│ │ [c] Comida       R$ 142,40 │ │        │ │ 1/12                 31/12 │ │
│ │     de R$ 200,00           │ │        │ │ Sobram R$ 57,60            │ │
│ │ [t] Transporte    R$ 98,30 │ │        │ │ para 13 dias.              │ │
│ │     [→] Passou R$ 8,30 do  │ │        │ │ Mudar orçamento            │ │
│ │     orçamento de R$ 90,00  │ │        │ └────────────────────────────┘ │
│ └────────────────────────────┘ │        │ [c] Gastos em Comida, de todos │
│ Ver todas as categorias        │        │     os meses                   │
└────────────────────────────────┘        └────────────────────────────────┘

 desktop (1440): Início
┌──────────┬──────────────────────────┬──────────────────────────────────┐
│ grana    │ Seu fôlego               │ Onde mais foi este mês           │
│          │ Ainda dá para gastar hoje│ ┌──────────────────────────────┐ │
│ Início   │ R$ 14,19                 │ │ [m] Mercado        R$ 156,47 │ │
│ Lançam.  │ dos R$ 26,09 por dia     │ │     34% dos gastos           │ │
│ Ajustes  │ ━━━━━━━━━━━━━━━━━━━━━░│  │ │ [c] Comida         R$ 142,40 │ │
│          │ hoje             31/12   │ │     de R$ 200,00             │ │
│          │ (No limite) frase…       │ │ [t] Transporte      R$ 98,30 │ │
│          │ [    Registrar gasto   ] │ │     [→] Passou R$ 8,30 do    │ │
│          │                          │ │     orçamento de R$ 90,00    │ │
│          │                          │ └──────────────────────────────┘ │
└──────────┴──────────────────────────┴──────────────────────────────────┘

 desktop (1440): Lançamentos › Comida
┌──────────┬──────────────────────────┬──────────────────────────────────┐
│ grana    │ Lançamentos              │ Comida em dezembro               │
│          │ ┌──────────────────────┐ │ ┌──────────────────────────────┐ │
│ Início   │ │ formulário de        │ │ │ R$ 142,40 de R$ 200,00       │ │
│ Lançam.  │ │ registro, como hoje  │ │ │ ████████████████┃██░░░░░░░░░ │ │
│ Ajustes  │ │                      │ │ │ Sobram R$ 57,60 para 13 dias.│ │
│          │ │                      │ │ │ Mudar orçamento              │ │
│          │ └──────────────────────┘ │ └──────────────────────────────┘ │
│          │                          │ Gastos em Comida, de todos…      │
└──────────┴──────────────────────────┴──────────────────────────────────┘
```

- **Ganha:** quem não usa não vê nada novo; o aviso aparece onde a pessoa já olha; nenhuma tela nova.
- **Perde:** não existe um lugar com todos os orçamentos lado a lado, e a descoberta depende de tocar numa categoria ou passar por Ajustes.
- **Cuidado no celular:** hoje o filtro abre em Lançamentos com o formulário no topo, e o cartão ficaria abaixo dele. O link passa a levar direto ao trecho da categoria.

### Opção B: tela própria "Orçamentos"

Um quarto item na navegação, com todos os orçamentos e suas barras. O Início ganha só uma linha, quando há o que dizer.

```
 celular (390): Orçamentos                  desktop (1440): Orçamentos
┌────────────────────────────────┐        ┌──────────┬───────────────────┬──────────────────┐
│ Orçamentos                     │        │ grana    │ Orçamentos        │ Sem orçamento    │
│ O traço marca hoje, 19/12.     │        │          │ O traço marca     │ ┌──────────────┐ │
│ ┌────────────────────────────┐ │        │ Início   │ hoje, 19/12.      │ │ [m] Mercado  │ │
│ │ [c] Comida                 │ │        │ Lançam.  │ ┌───────────────┐ │ │     Definir  │ │
│ │ R$ 142,40 de R$ 200,00     │ │        │ Orçam.   │ │ [c] Comida    │ │ │ [l] Lazer    │ │
│ │ ████████████████┃██░░░░░░░ │ │        │ Ajustes  │ │ ███████┃█░░░░ │ │ │     Definir  │ │
│ │ Sobram R$ 57,60 p/ 13 dias │ │        │          │ │ Sobram…       │ │ └──────────────┘ │
│ │ [t] Transporte             │ │        │          │ │ [t] Transporte│ │                  │
│ │ R$ 98,30 de R$ 90,00       │ │        │          │ │ ███████┃█████ │ │                  │
│ │ ████████████████┃█████████ │ │        │          │ │ Passou R$ 8,30│ │                  │
│ │ [→] Passou R$ 8,30         │ │        │          │ └───────────────┘ │                  │
│ └────────────────────────────┘ │        └──────────┴───────────────────┴──────────────────┘
│ [     Definir orçamento      ] │
├────────────────────────────────┤         Início ganha só esta linha, abaixo da lista:
│ Início  Lançam.  Orçam. Ajustes│         "Transporte passou do orçamento. Ver orçamentos"
└────────────────────────────────┘
```

- **Ganha:** visão de conjunto, descoberta imediata e espaço para crescer.
- **Perde:** um recurso opcional ocupa lugar fixo na navegação, que aceita no máximo 4 itens e já tem 3, e a Fase 5 (metas) pode querer a mesma vaga. Quem não usa vê uma tela vazia. Uma tela de barras por categoria puxa o app para o painel de gastos que o PRODUCT.md recusa.

### Recomendação: A

Ela mantém a ordem do produto (tempo primeiro, categoria depois) e cabe em quem terá um ou dois orçamentos, que é o uso provável da persona. **Só Ajustes** foi descartado porque esconderia o progresso longe da decisão. Se mais adiante muita gente tiver vários orçamentos, a tela da B pode nascer reaproveitando a mesma barra.

## 4. Renda irregular

- **Opcional de verdade:** nenhum convite no Início, nenhum passo no primeiro uso, nenhum aviso de "você ainda não tem orçamento".
- **Um campo só:** o valor por mês. Nada de período, data de início ou tipo.
- **Uma referência para quem não sabe quanto pôr:** "Em novembro foram R$ 182,40 em Comida." Só aparece se houver gasto no mês anterior. É informação, não meta sugerida.
- **Mudar é normal:** "Mudar orçamento" fica sempre à mão, vale na hora e não guarda histórico de mudanças. Tirar o orçamento oferece Desfazer.
- **Todo mês começa do zero:** passar do orçamento em dezembro não desconta nada de janeiro.
- **Entrada de dinheiro não mexe no orçamento.** Ela já aparece no R$ por dia.

## 5. Estados que não se confundem com os da régua

| | Régua de fôlego | Orçamento |
|---|---|---|
| Responde | o dinheiro chega ao fim do mês? | gastei nisto o que eu queria? |
| Tudo bem | selo "Folgado", menta, `wind` | **silêncio**: só os números |
| Atenção | selo "No limite", lavanda, `gauge` | "Indo rápido", texto neutro, `chevrons-right` |
| Pior caso | selo "Apertado", coral, `triangle-alert`, cartão de aviso | "Passou R$ 8,30 do orçamento", texto coral, `arrow-right-from-line` |
| Forma | pílula de 16px, cor do estado | barra de 6px, cantos de 2px, sempre neutra |
| Começa em | hoje | dia 1 |
| Marca própria | hachurado no trecho descoberto | traço vertical em "hoje" |

- **Palavras proibidas no orçamento:** folgado, no limite, apertado, fôlego, cobertura e também "limite", que faria "limite de Comida" brigar com "No limite".
- **Sem selo, sem fundo colorido e sem cartão de aviso.** O selo é só da régua.
- **Coral só no estourado, e só na frase e no ícone**, nunca na barra. "Indo rápido" é neutro porque ainda não aconteceu nada.
- O orçamento nunca abre o cartão "Seu fôlego está curto": quem decide isso é a régua.

### A barra (dataviz)

- Forma: medidor com marca de referência (*bullet*). O dado é uma razão contra um teto, com uma segunda referência, o tempo.
- Trilho `linha`, preenchimento `texto-suave`, traço de hoje em `texto` com 2px de largura, 4px para cada lado da barra e contorno de 2px na cor do cartão.
- Contraste medido:

| Par | Claro | Escuro |
|---|---|---|
| Preenchimento / trilho | 5,01 | 5,98 |
| Preenchimento / cartão | 6,55 | 7,98 |
| Traço / trilho | 12,88 | 11,54 |
| Frase em coral / cartão | 5,95 | 8,24 |

- O traço sobre o preenchimento daria só 2,57 no claro e 1,93 no escuro; por isso o contorno.
- **Desvio consciente do `dataviz`**, que sugere pintar o medidor pela gravidade: aqui a cor de estado pertence à régua. A gravidade vai no texto e no ícone.
- Acima de 100%, a barra fica cheia e o excesso vai na frase.
- `role="meter"` com `aria-valuetext`: "142 reais e 40 centavos de 200 reais. Já passaram 19 dos 31 dias do mês."

## Textos (ux-copy)

| Situação | Texto |
|---|---|
| Início, sem aviso | "de R$ 200,00" |
| Início, indo rápido | "Indo rápido: já foi 84% de R$ 200,00" (só descreve; não fala em sobra, que poderia soar como permissão) |
| Início, passou | "Passou R$ 8,30 do orçamento de R$ 90,00" |
| Detalhe, sem aviso | "Sobram R$ 57,60 para 13 dias." |
| Detalhe, último dia | "Sobram R$ 57,60 para hoje." |
| Detalhe, indo rápido | "Indo rápido: sobram R$ 32,00 para 13 dias." |
| Usou tudo, sem passar | "Você usou todo o orçamento. Ainda faltam 12 dias." (conta a partir de amanhã) |
| Detalhe, passou | "Passou R$ 8,30 do orçamento. Se o mês mudou, mude o valor." |
| Mais sobra do que dinheiro | "Sobram R$ 57,60 no orçamento, mas você tem R$ 20,00 até o fim do mês." |
| Sem orçamento, no detalhe | botão fantasma "Definir orçamento" |
| Campo | "Orçamento por mês"; em Ajustes, "Orçamento por mês (opcional)" |
| Salvar / tirar | "Salvar orçamento" / "Tirar orçamento" |
| Aviso ao tirar | "Comida ficou sem orçamento." + Desfazer |

Se não houver dinheiro disponível: "Sobram R$ 57,60 no orçamento, mas seu dinheiro do mês já está comprometido."

## Dados

- `Categoria.orcamento?: number`, em centavos por mês, sempre maior que zero. Ausente = sem orçamento.
- Campo opcional: a versão do armazenamento continua 2, sem migração.
- Conta os mesmos gastos do "Onde mais foi": variáveis, do mês de hoje, até hoje, sem contas fixas.
- "Outros" pode ter orçamento. Excluir uma categoria leva o orçamento junto, e o Desfazer devolve os dois. Os gastos dela passam a contar em "Outros", inclusive no orçamento de "Outros".
- Orçamento criado no meio do mês considera o mês inteiro.
- No Início, a lista continua com as 3 maiores e ganha também as categorias que estão indo rápido ou passaram, para um aviso nunca ficar escondido em "Ver todas".

## Demo

Só Comida tem orçamento, calculado para ficar sem aviso em qualquer dia do mês. O demo mostra o recurso sem começar com alerta.

## Documentos a atualizar na entrega

- **PRODUCT.md:** orçamento em Capabilities, opcional e fora da fórmula do R$ por dia.
- **DESIGN.md:** componente "Orçamento", e a regra de que cor de estado e selo são só da régua.

# Fase 5: metas de economia

Decisão do dono do produto (20/12/2026): a contribuição mensal funciona como uma conta fixa ("Guardar para Viagem: R$ 100,00 por mês") e sai antes da divisão do R$ por dia, reaproveitando o modelo atual. Quem não usa não vê nada novo no Início. As outras decisões abaixo são minhas e entram na seção "Decisões" do PR.

## Cálculo

`disponível = saldo − contas fixas pendentes − metas pendentes no mês`

- **Pendente:** uma meta é pendente no mês enquanto não tem um "guardado" registrado nem foi pulada nesse mês. Não tem dia: vale para o mês inteiro, como uma conta já vencida.
- **Guardar:** registra um gasto com `metaId`, data de hoje e descrição "Guardar para Viagem". O valor sai do saldo, porque o dinheiro foi para outro lugar (a caixinha, a poupança), e a meta deixa de ser pendente.
- **Fora do ritmo e das categorias:** esse gasto fica de fora do ritmo da régua, do "Onde mais foi", dos orçamentos e da sugestão de categoria, como o pagamento de conta fixa. Uma regra só, `ehGastoVariavel`, cobre os dois.
- **Já guardado antes do saldo:** "Já guardei este mês" registra o guardado antes do saldo informado, como "Já paguei este mês" nas contas. Não sai do saldo de novo.
- **Meta criada no meio do mês:** a contribuição inteira já conta neste mês, como uma conta fixa nova.
- **Conferência:** o cálculo continua coerente. Guardar reduz o saldo e o pendente na mesma medida, e o número do dia não muda ao marcar.

## Decisões de interface (minhas)

- **Pular este mês:** para quem tem renda irregular, a meta não pode virar dívida. "Pular este mês" tira a contribuição do cálculo deste mês, sem culpa e com Desfazer. No mês seguinte ela volta.
- **Valor-alvo opcional** ("Juntar R$ 3.000,00"): a meta mostra quanto já foi guardado, somando todos os meses, com uma barra neutra de progresso. Sem alvo, mostra só o total guardado.
- **Mudar a contribuição** vale na hora e não mexe no que já foi guardado.
- **Excluir uma meta** mantém no histórico o que já foi guardado, com Desfazer.
- **Ajustes:** nova seção "Metas de economia", depois de "Contas fixas", com criar, editar, excluir e o progresso.
- **Início:** só para quem tem meta. Ela aparece em "Ainda vence este mês", ao lado das contas, com "Marcar como guardado" e "Pular este mês". Sem meta, o Início fica igual ao de hoje.
- **Histórico:** o guardado aparece com o ícone de cofrinho, neutro, e "Meta · data".
- **CSV:** o guardado sai como gasto comum, sem categoria, como o pagamento de conta fixa (mesma limitação, issue #14). As metas em si não vão no arquivo.
- **Demo:** sem metas. Ele continua mostrando o app como ele é para quem acabou de chegar.

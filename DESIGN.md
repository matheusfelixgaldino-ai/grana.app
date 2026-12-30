---
name: grana.app
description: Quanto você pode gastar hoje, e quantos dias de fôlego isso compra.
colors:
  violeta: "#5B2BE0"
  violeta-deep: "#4A22C4"
  violeta-ink: "#4420B0"
  violeta-tint: "#EDE7FC"
  menta: "#178A63"
  menta-ink: "#126B4D"
  menta-tint: "#DDF5EA"
  ambar: "#A87008"
  ambar-ink: "#7A5200"
  ambar-tint: "#FDF0D0"
  coral: "#D4503B"
  coral-ink: "#B3341F"
  coral-tint: "#FCE7E2"
  paper: "#F5F3FB"
  surface: "#FFFFFF"
  ink: "#1D1130"
  ink-muted: "#625874"
  line: "#E4DEF0"
  line-strong: "#8579A0"
  night: "#0F0918"
  night-surface: "#1C132B"
  night-raised: "#2C2048"
  night-line: "#33274A"
  night-line-strong: "#7D6C98"
  night-text: "#F5F1FC"
  night-muted: "#B5A9C9"
  night-ink: "#140A26"
  violeta-night: "#A98DFF"
  violeta-night-hover: "#BDA8FF"
  violeta-night-ink: "#C9B8FF"
  menta-night: "#7FDDBE"
  menta-night-tint: "#143A30"
  ambar-night: "#FFC247"
  ambar-night-tint: "#3D2C0C"
  coral-night: "#FF9580"
  coral-night-tint: "#45201E"
  bloco: "#2A1159"
  bloco-night: "#32176A"
  bloco-luz: "#4A22B0"
  bloco-luz-night: "#4A25A8"
  bloco-trilho: "#1C0A40"
  bloco-numero: "#CFF25A"
  bloco-suave: "#D6CBEF"
  bloco-folgado: "#7BE8BF"
  bloco-limite: "#FFC247"
  bloco-apertado: "#FF9C88"
  serie: "#8F72E8"
  serie-night: "#7A5FD0"
  cat-ambar: "#8A5A00"
  cat-ambar-tint: "#FBF0D9"
  cat-ambar-night: "#F2C46B"
  cat-ambar-night-tint: "#3A2C12"
  cat-oliva: "#5A6812"
  cat-oliva-tint: "#EEF2D5"
  cat-oliva-night: "#C5D67A"
  cat-oliva-night-tint: "#2B3115"
  cat-azul: "#1F5FA8"
  cat-azul-tint: "#E3EEFA"
  cat-azul-night: "#8DBDF2"
  cat-azul-night-tint: "#16273D"
  cat-magenta: "#A02C7A"
  cat-magenta-tint: "#F9E4F1"
  cat-magenta-night: "#F29AD3"
  cat-magenta-night-tint: "#3D1A33"
  cat-ardosia: "#4F5D6B"
  cat-ardosia-tint: "#E9EDF1"
  cat-ardosia-night: "#B5C1CC"
  cat-ardosia-night-tint: "#262C33"
typography:
  hero-number:
    fontFamily: "'Bricolage Grotesque', 'Figtree', system-ui, sans-serif"
    fontSize: "clamp(6rem, 31vw, 9.25rem)"
    fontWeight: 750
    lineHeight: 0.95
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "'Bricolage Grotesque', 'Figtree', system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  title:
    fontFamily: "'Bricolage Grotesque', 'Figtree', system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  body:
    fontFamily: "'Figtree', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  body-strong:
    fontFamily: "'Figtree', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "0em"
  label:
    fontFamily: "'Figtree', system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.01em"
  amount:
    fontFamily: "'Figtree', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0em"
rounded:
  sm: "8px"
  md: "14px"
  lg: "22px"
  xl: "26px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "32px"
  3xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.violeta}"
    textColor: "{colors.surface}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.pill}"
    padding: "14px 24px"
    height: "52px"
  button-primary-hover:
    backgroundColor: "{colors.violeta-deep}"
    textColor: "{colors.surface}"
  button-primary-dark:
    backgroundColor: "{colors.violeta-night}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.pill}"
    height: "52px"
  button-primary-dark-hover:
    backgroundColor: "{colors.violeta-night-hover}"
    textColor: "{colors.night-ink}"
  button-secondary:
    backgroundColor: "{colors.violeta-tint}"
    textColor: "{colors.violeta-ink}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.pill}"
    padding: "14px 24px"
    height: "52px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "24px"
  card-dark:
    backgroundColor: "{colors.night-surface}"
    textColor: "{colors.night-text}"
    rounded: "{rounded.xl}"
    padding: "24px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "14px 16px"
    height: "52px"
  selo-folgado:
    backgroundColor: "{colors.menta-tint}"
    textColor: "{colors.menta-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "6px 12px 6px 8px"
  selo-no-limite:
    backgroundColor: "{colors.ambar-tint}"
    textColor: "{colors.ambar-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "6px 12px 6px 8px"
  selo-apertado:
    backgroundColor: "{colors.coral-tint}"
    textColor: "{colors.coral-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "6px 12px 6px 8px"
  regua-track:
    backgroundColor: "{colors.line}"
    rounded: "{rounded.pill}"
    height: "16px"
  regua-fill-folgado:
    backgroundColor: "{colors.menta}"
    rounded: "{rounded.pill}"
    height: "16px"
  regua-fill-no-limite:
    backgroundColor: "{colors.ambar}"
    rounded: "{rounded.pill}"
    height: "16px"
  regua-fill-apertado:
    backgroundColor: "{colors.coral}"
    rounded: "{rounded.pill}"
    height: "16px"
  card-inicio:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "24px"
  bloco-principal:
    backgroundColor: "{colors.bloco}"
    textColor: "{colors.surface}"
    rounded: "{rounded.xl}"
    padding: "24px"
  button-bloco:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.bloco}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.pill}"
    padding: "8px 26px"
    height: "52px"
  nav-pilula:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
    rounded: "{rounded.xl}"
    padding: "5px"
  nav-cabecalho:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.pill}"
    padding: "5px"
---

# Design System: grana.app

## Overview

**Creative North Star: "Fôlego"**

O grana.app trata dinheiro como ar: quanto você tem para respirar até o fim do mês. A tela principal é uma frase com um número enorme ("você pode gastar **R$ 87,40** por dia") apoiada numa régua horizontal que mostra quantos dias esse dinheiro cobre. Todo o resto (lançamentos, contas fixas, ajustes) é secundário e fica abaixo da dobra ou atrás de um toque.

A personalidade vem do contraste entre um número de display grosso e expressivo (Bricolage Grotesque, com os cortes apertados de uma grotesca de cartaz) e uma interface calma, de pouca densidade e com muito ar entre os blocos. O fundo é um papel levemente violeta, não branco hospital; o violeta elétrico marca a ação e a marca; menta, âmbar e coral existem para dizer em que estado está o fôlego. O app tem tom de amigo prático, não de coach nem de mantra: nada de gradientes etéreos, ilustrações de pessoas flutuando ou ondas de respiração.

A densidade é baixa na tela principal (um número, uma régua, uma ação) e média nas listas. O uso é no celular, com uma mão, em pé na fila do mercado: alvos grandes, leitura em dois segundos.

**Key Characteristics:**
- Um número herói por tela, em Bricolage Grotesque, com o "R$" e os centavos reduzidos. No Início ele vive num cartão roxo, o único com degradê.
- A régua de fôlego é o único gráfico do cartão principal e o único com cor de estado, e sempre traz um texto ao lado. Os outros gráficos vêm depois dela.
- Os estados (folgado, no limite, apertado) são comunicados juntos por ícone, rótulo, cor e, no apertado, por um padrão hachurado.
- Coral no lugar do vermelho: o alerta é quente, não alarmante.
- Temas claro e escuro de primeira classe, com contraste AA verificado nos dois.

## Colors

A paleta se chama **"Fôlego Elétrico"**: um violeta vivo só para marca e ação, três cores de estado (menta, âmbar e coral) e neutros arroxeados em vez de cinzas puros. O roxo nunca descreve estado, e cor de estado nunca pede clique. Os mínimos (4,5:1 para texto; 3:1 para régua, bordas de campo e foco) são conferidos por `tests/lib/cores.test.ts`, que lê os tokens de `globals.css` e a faixa de `sobre.css`.

Cada cor de estado tem três papéis, que não podem ser trocados entre si: **preenchimento** (a barra da régua e os ícones, ≥ 3:1 contra o fundo e contra o trilho), **tinta** (texto colorido, ≥ 4,5:1 sobre o fundo e sobre a tonalidade) e **tonalidade** (fundo de selo e de aviso, nunca usado sozinho para transmitir informação).

### Primary
- **Violeta** (`violeta`): é a cor da ação e da marca: botão primário, links, seleção, item ativo da navegação, logotipo, anel de foco e aviso de estimativa. Atinge 7,3:1 sobre a superfície branca e 6,7:1 no papel.
- **Violeta fundo** (`violeta-deep`): hover e pressionado do botão primário (9,1:1 com o texto branco).
- **Violeta tonalidade e tinta** (`violeta-tint`, `violeta-ink`): fundo e texto do botão secundário e da faixa de dados de exemplo (8,4:1 entre si).

### Estados
- **Menta** (`menta`, `menta-ink`, `menta-tint`): é a cor do estado **folgado** e das entradas de dinheiro. O preenchimento chega a 3,9:1 no papel e 3,3:1 no trilho; a tinta, a 5,9:1 no papel e 5,7:1 na tonalidade.
- **Âmbar** (`ambar`, `ambar-ink`, `ambar-tint`): é a cor do estado **no limite**, e só dele. O preenchimento chega a 3,8:1 no papel e 3,2:1 no trilho; a tinta, a 6,3:1 no papel e 6,1:1 na tonalidade.
- **Coral** (`coral`, `coral-ink`, `coral-tint`): é a cor do estado **apertado**, dos valores negativos e dos erros, e substitui o vermelho em todo o produto. O preenchimento chega a 3,8:1 no papel e 3,2:1 no trilho; a tinta, a 5,6:1 no papel e 5,2:1 na tonalidade.

### Neutral
- **Papel** (`paper`): fundo de página no tema claro, um branco levemente violeta.
- **Superfície** (`surface`): fundo de cartões, campos e barra de navegação.
- **Tinta** (`ink`): texto principal (17,9:1 na superfície).
- **Tinta suave** (`ink-muted`): texto secundário, datas e legendas (6,6:1 na superfície, 6,0:1 no papel, 5,5:1 na violeta-tint).
- **Linha** (`line`): trilho vazio da régua e divisores. É decorativa e não carrega informação sozinha.
- **Linha forte** (`line-strong`): bordas de campos e marcas de fim da régua (4,0:1 na superfície, 3,6:1 no papel).

### Tema escuro
- **Quem escolhe:** sem escolha, o app segue o aparelho e acompanha se ele mudar. A pessoa pode fixar claro ou escuro no cabeçalho, e voltar a seguir o aparelho em Ajustes › Tema. A escolha fica no navegador, na chave `grana:tema`, separada dos dados: apagar, importar ou restaurar dados não muda o tema. Com o armazenamento bloqueado, vale até fechar a página.
- **Como se aplica:** `data-tema` no `<html>`, posto por um script no `<head>` antes da primeira pintura, em todas as rotas. Os tokens escuros valem com o aparelho no escuro e sem `data-tema="claro"`, ou com `data-tema="escuro"`; `dark:`, `color-scheme`, a cor da barra do navegador e as capturas de `/sobre` seguem a mesma regra. Os tokens ficam em dois blocos iguais em `globals.css` e em `sobre.css`, e um teste falha se eles divergirem. Não use `light-dark()`, nem `prefers-color-scheme` sozinho.
- **Neutros**: `night` (fundo), `night-surface` (cartões), `night-raised` (folhas, menus e fundo secundário), `night-line` (trilho e divisores), `night-line-strong` (bordas de campo, 3,8:1 na superfície e 4,2:1 no fundo), `night-text` (16,0:1 na superfície) e `night-muted` (8,1:1 na superfície).
- **Ação**: `violeta-night` (6,7:1 na superfície, 7,4:1 no fundo), com `violeta-night-hover` no hover e texto `night-ink` por cima (7,2:1 e 9,3:1). Sobre o fundo secundário (`night-raised`), o texto é `violeta-night-ink` (8,4:1).
- **Estados**: `menta-night`, `ambar-night` e `coral-night` funcionam ao mesmo tempo como preenchimento e como tinta (≥ 8,3:1 sobre `night-surface`, ≥ 6,4:1 sobre o trilho). As tonalidades `*-night-tint` são os fundos de selo, com texto de estado ≥ 6,6:1.
- **Marca de fim da régua**: `night-line-strong` fica em 2,9:1 contra o trilho, mas o traço passa 4px acima e abaixo dele, onde tem 4,2:1 contra o fundo. No claro são 3,1:1 e 3,6:1.

### Bloco principal
Cores do cartão principal do Início, que aparece também no primeiro saldo, com a pergunta no lugar do número, e na abertura de `/sobre`, com a conta que a pessoa preenche. No máximo um por tela. O fundo é `radial-gradient(circle at 88% 0%, luz, bloco 62%)`. Todo texto passa de 4,5:1 também sobre a luz, a parte mais clara do degradê.

| Token | Claro | Escuro | Menor contraste (fundo, luz e trilho do bloco) |
|---|---|---|---|
| `--bloco` / `--bloco-luz` | `bloco` / `bloco-luz` | `bloco-night` / `bloco-luz-night` | fundos |
| `--bloco-trilho` | `bloco-trilho` | igual | fundo |
| `--bloco-texto` (frase do estado, fundo do botão) | `surface` | igual | 9,8:1 |
| `--bloco-botao-texto` | `bloco` | igual | 10,3:1 (sobre o botão, no hover) |
| `--bloco-numero` | `bloco-numero` | igual | 7,7:1 |
| `--bloco-texto-suave` | `bloco-suave` | igual | 6,4:1 |
| `--bloco-folgado` | `bloco-folgado` | igual | 6,6:1 |
| `--bloco-limite` | `bloco-limite` | igual | 6,1:1 |
| `--bloco-apertado` | `bloco-apertado` | igual | 4,8:1 |

### Série dos gráficos
`--serie` (`serie` no claro, `serie-night` no escuro) pinta barras e colunas: 3,66:1 na superfície e 3,33:1 no papel; no escuro, 3,72:1 e 4,08:1. É um violeta mais calmo que o da ação, que marca o dia escolhido e a linha do saldo.

### Categorias
Cinco tons só para o ícone de categoria (Fase 3): **âmbar**, **oliva**, **azul**, **magenta** e **ardósia**. Cada um tem tinta (o ícone) e tonalidade (o fundo do ícone), mais as duas versões `-night`. Hex no frontmatter (`cat-*`) e em `src/lib/categorias/tons.ts`; um teste confere que `globals.css` usa os mesmos.

| Tom | Matiz | Tinta: superfície / papel / tonalidade | Night: night-surface / tonalidade |
|---|---|---|---|
| Âmbar | 39° | 5,93 / 5,39 / 5,24 | 10,94 / 8,32 |
| Oliva | 70° | 6,13 / 5,58 / 5,34 | 11,27 / 8,55 |
| Azul | 212° | 6,44 / 5,86 / 5,48 | 9,08 / 7,68 |
| Magenta | 320° | 6,70 / 6,09 / 5,55 | 8,78 / 7,42 |
| Ardósia | 210° | 6,75 / 6,14 / 5,74 | 9,74 / 7,69 |

### Named Rules
**The Coral Rule.** O grana.app não tem vermelho. Todo alerta, valor negativo e erro usa coral. Se aparecer um `#FF0000`, um `red-500` ou equivalente, isso é um bug.

**The One Purple Block Rule.** O cartão principal é o único lugar do app com degradê e com botão branco, e aparece no máximo uma vez por tela: no Início, com o número do dia; no primeiro saldo, com a pergunta que leva a ele; e na abertura de `/sobre`, com a pergunta, a conta e o número. É uma exceção registrada: ela dá à pergunta e à resposta um palco que nenhum outro bloco tem. Um segundo cartão roxo na mesma tela, outro degradê ou outro botão branco tiram a força do primeiro.

**The Three Roles Rule.** Preenchimento, tinta e tonalidade não se trocam. Não existe texto em `menta`, `ambar` ou `coral` no tema claro (falham 4,5:1 como texto pequeno) nem texto sobre esses preenchimentos; texto colorido usa sempre a variante `-ink`.

**The Quiet Brand Rule.** O violeta é a única cor de ação (no cartão principal, já roxo, a ação é o botão branco: The One Purple Block Rule), e o roxo fica só para marca e ação. Menta, âmbar e coral nunca aparecem em botões: eles descrevem estado, não pedem clique.

**The Ruler Owns State Rule.** Selo, cor de estado (menta, âmbar, coral como estado) e o cartão "Seu fôlego está curto" são só da régua de fôlego. Orçamento e meta nunca têm selo, fundo colorido ou barra colorida: as barras deles são neutras, e a gravidade vai no texto e no ícone. A única exceção é "Passou do orçamento", com texto e ícone em coral (`-ink`), nunca na barra.

**The Category Rule.** Categoria nunca é identificada só pela cor nem só pelo ícone: aparece sempre ícone + nome. A cor pinta só o ícone e o fundo dele, nunca o nome nem o valor. Os tons ficam a pelo menos 30° das matizes de coral (8°), menta (160°) e violeta (256°), para nunca parecerem estado nem ação. **Exceção registrada:** o âmbar de categoria (39°) fica perto do âmbar de "No limite" (39°). É aceito porque a categoria pinta só o ícone, sempre com o nome ao lado, e o estado sempre traz ícone próprio, rótulo e régua. Ícones são SVG da Lucide, nunca emoji.

## Typography

**Display Font:** Bricolage Grotesque (com fallback para Figtree e system-ui)
**Body Font:** Figtree (com fallback para system-ui)

**Character:** Bricolage tem a irreverência de um cartaz de feira: largura variável, terminais com personalidade, contraste de peso forte. Figtree é limpa, geométrica e amigável, e some quando precisa sumir. A tensão entre as duas é o que tira o app do território "meditação genérica".

Bricolage é variável (eixos `wght` 200–800, `opsz` 12–96, `wdth` 75–100). Use `font-optical-sizing: auto`; no número do cartão principal, fixe `font-variation-settings: "opsz" 96` (as medidas que o encolhem até caber valem para esse desenho). Carregue as duas famílias com `font-display: swap` e faça subset para latin + latin-ext.

### Hierarchy
- **Hero number** (750, clamp de 6 a 9,25rem, line-height 0,95, tracking −0,04em): é só o valor do R$ por dia, uma vez por tela. O "R$" fica a 0,32em, alinhado no topo; os centavos, a 0,45em, na linha de base. "/dia" é Figtree `label`. Em `/sobre` é o mesmo.
- **Headline** (Bricolage 700, 1,75rem, 1,1): títulos de tela ("Seu fôlego", "Contas do mês").
- **Title** (Bricolage 600, 1,25rem, 1,2): títulos de cartão e de folha.
- **Body** (Figtree 400, 1rem, 1,5): texto corrido, com no máximo 60ch.
- **Body strong** (Figtree 600): botões e destaques dentro de frase.
- **Label** (Figtree 600, 0,8125rem, +0,01em, em caixa normal): selos de estado, rótulos de campo, legendas da régua, navegação.
- **Valor em destaque** (Bricolage 700, 2,5rem, `"opsz" 96`): o campo de valor de Lançamentos e o do primeiro saldo. É o único número em display dessas telas. O saldo de Ajustes usa a mesma fonte em 2rem.
- **Amount** (Figtree 600, 1rem, `font-variant-numeric: tabular-nums`): valores em listas e tabelas, alinhados à direita. Antes de lançar, verifique se a versão hospedada do Figtree tem a feature `tnum`; se não tiver, use `font-feature-settings: "tnum"` com uma família de fallback que a tenha.

### Named Rules
**The One Loud Number Rule.** Bricolage em tamanho de display aparece no máximo uma vez por tela, e só para o R$ por dia (ou para o valor que a tela existe para responder). Em Lançamentos, é o campo de valor em destaque. Dois números heróis competem, e aí o usuário não sabe para onde olhar.

**The No-Caps Rule.** Nada em caixa alta, nem rótulos. O tom é de conversa, não de painel de controle.

## Layout

**Início: blocos.** A tela é uma grade de cartões. A partir de 1024px, largura máxima de 1200px, margem de 32px, 12 colunas e 16px entre os blocos:

| Linha | 7 colunas | 5 colunas |
|---|---|---|
| 1 | cartão principal | "Ainda vence este mês" e, embaixo, "Onde mais foi este mês" |
| 2 | "Seu mês, dia a dia", nas 12 colunas | |
| 3 | "Últimos lançamentos", nas 12 colunas | |

O cartão principal tem a altura do próprio conteúdo: com muitas contas à direita, ele não estica nem abre um vazio no meio, e o que sobra embaixo dele é fundo da página.

Abaixo de 1024px é uma coluna só, com margem de 16px e no máximo 592px, na ordem: principal, "Ainda vence este mês", "Onde mais foi este mês", "Seu mês, dia a dia", "Últimos lançamentos". A ordem no DOM é a mesma em todas as larguras.

**Lançamentos: a grade do Início.** A partir de 1024px, a mesma largura, margem, 12 colunas e 16px entre os blocos: o formulário em 5 colunas e o histórico em 7. O formulário acompanha a rolagem, a 24px do topo, só quando cabe inteiro na altura da janela; se não couber (janela baixa, fonte grande, muitas categorias), rola com a página, para "Salvar" nunca ficar fora de alcance. A medida é feita em JavaScript, porque o CSS não conhece a altura do formulário; se ele crescer e deixar de caber com a página rolada (categorias, erro), a página rola junto e ele continua no mesmo lugar da tela. Abaixo de 1024px, uma coluna com margem de 16px e máximo de 592px, na ordem: título, formulário (16px abaixo dele), histórico.

**Ajustes: duas colunas iguais.** A mesma largura e margem do Início. A partir de 1024px, duas colunas iguais com 16px entre elas: à esquerda, Saldo, Contas fixas e Metas de economia; à direita, Categorias, Cópia de segurança, Planilha (CSV) e Tema. Abaixo disso, uma coluna com margem de 16px e máximo de 592px, na mesma ordem. Cada seção é um cartão só, com 16px entre eles.

**Primeiro saldo: uma coluna.** Centralizada, com margem de 16px e máximo de 592px (640px a partir de 1024px), e dois cartões a 16px um do outro: o cartão principal com a pergunta, o campo e "Começar"; e um cartão comum com o exemplo e o link para `/sobre`. Quem já registrou algo sem informar o saldo vê só o link, sem cartão. Em 390 × 844, "Começar" termina a no máximo 500px do topo, para continuar à vista com o teclado aberto. Sem luz que segue o mouse e sem animação de entrada.

**Apresentação (`/sobre`): cartões na grade do Início.** A mesma largura e margem do Início, sobre `--fundo`, com 16px entre os cartões e respiro de 24px (40px a partir de 1024px). No topo, a marca e os botões de tema do app, sem navegação. A partir de 1024px:

| Linha | 7 colunas | 5 colunas |
|---|---|---|
| 1 | cartão principal: pergunta, conta, número e botões | nele mesmo, a captura do Início no celular (300px), cortada pela borda de baixo |
| 2 | "Um número em vez de um extrato", nas 12 colunas, com a captura do Início no computador | |
| 3 | "Veja como o mês vai terminar" | "Só o valor é obrigatório", com a captura cortada pela borda de baixo |
| 4 | "Até onde o dinheiro chega", nas 12 colunas: selo, régua e frase em três colunas | |
| 5 | "Feito para quem ganha pouco…", nas 12 colunas: título em 5, os quatro pontos em 2 × 2 nas outras 7 | |

Abaixo de 1024px é uma coluna, a abertura não tem captura e as outras são as de celular, com no máximo 22rem. Em 390 × 844, o número e "Abrir o app" aparecem inteiros sem rolar. A faixa violeta do fim e o rodapé ocupam a largura toda. Cartão com captura cortada usa `overflow: clip`: com `hidden`, ele ainda rola por dentro.

As telas de aviso (erro de armazenamento, página não encontrada) são uma coluna de até 480px (560px em `md`), centralizada na janela.

O cartão principal segue sempre esta ordem: rótulo → número do dia → "dos R$ X por dia" → régua → estado com a frase → "Registrar gasto" → aviso, só no apertado. Em Lançamentos, os campos ficam a 12px um do outro no celular e a 20px a partir de 1024px. Abaixo de 1024px, "Data" e "Salvar" dividem a mesma linha (se não couberem, "Salvar" desce); em 390 × 844, com as 8 categorias iniciais, com ou sem a faixa de exemplo, "Salvar" aparece inteiro acima da navegação, sem flutuar sobre campo nenhum. Em Ajustes, os blocos de um cartão e os campos ficam a 20px um do outro.

Alvos de toque têm no mínimo 48×48px, e botões principais têm 52px de altura **mínima** (`min-h`, nunca altura fixa: com fonte grande o rótulo quebra e o botão cresce). A ação primária fica na metade inferior da tela, ao alcance do polegar. A pílula de navegação tem 3 a 4 destinos e respeita `env(safe-area-inset-bottom)`.

### Breakpoints

Mobile-first: cada faixa só acrescenta regras à anterior, e abaixo de 768px tudo continua como na referência de 390px.

| Faixa | Largura | Navegação | Conteúdo |
|---|---|---|---|
| base | < 768px (referência: 390) | linha do topo com marca e tema; pílula flutuante | uma coluna, com margem de 16px |
| `md` | ≥ 768px | linha do topo; pílula flutuante (máx. 560px) | uma coluna, até 592px |
| `lg` | ≥ 1024px | cabeçalho: marca à esquerda, pílula centralizada, tema à direita | Início e Lançamentos em 12 colunas, Ajustes em 2 iguais; máx. 1200px, margem de 32px |
| `xl` | ≥ 1440px (`--breakpoint-xl: 90rem`) | igual a `lg` | igual a `lg` |

O layout troca só por CSS, nunca por `matchMedia` em JavaScript: não há diferença entre servidor e cliente nem duas versões da mesma tela.

## Elevation & Depth

A profundidade vem de camadas de tom, não de sombra. No claro, a ordem é papel → superfície branca → tonalidades; no escuro, `night` → `night-surface` → `night-raised`. Os cartões não têm sombra em repouso. Só têm sombra a pílula de navegação do celular, a folha inferior (bottom sheet), os menus e o aviso de Desfazer, que precisam se separar do conteúdo que cobrem.

### Shadow Vocabulary
- **Pílula** (`box-shadow: 0 8px 32px rgba(42, 17, 89, 0.18)`): navegação flutuante abaixo de 1024px, no claro. No escuro, borda de 1px em `night-line`, sem sombra.
- **Folha** (`box-shadow: 0 -8px 32px rgba(29, 17, 48, 0.12)`): bottom sheets e menus. No tema escuro, troque a sombra por `night-raised` com borda superior de 1px em `night-line`.

### Named Rules
**The Flat-At-Rest Rule.** Nada flutua sem motivo. Se um elemento tem sombra, ele está por cima de outro conteúdo naquele momento.

## Shapes

As formas são arredondadas e macias, mas não infantis. Os cartões e a pílula de navegação do celular usam `rounded.xl` (26px); o campo de valor em destaque e a confirmação da tela de erro, `rounded.lg` (22px); campos e listas agrupadas, `rounded.md` (14px); elementos pequenos, `rounded.sm` (8px); e botões, selos e a régua são pílulas completas (`rounded.pill`). A pílula é a forma-assinatura: a régua de fôlego, os botões e os selos compartilham a mesma silhueta, o que faz da régua parte da linguagem e não um gráfico colado na tela.

Bordas de 1px aparecem só onde há interação (campos) ou separação de lista. Os cartões se distinguem pelo tom, sem borda.

## Components

### Buttons
- **Shape:** pílula (`rounded.pill`), com 52px de altura mínima e largura total na coluna mobile (a exceção é "Salvar", em Lançamentos, ao lado da Data).
- **Primary:** fundo `violeta` com texto branco em Figtree 600 (7,3:1). No escuro, o fundo vira `violeta-night` e o texto, `night-ink` (7,2:1).
- **Hover / Focus:** o hover escurece para `violeta-deep` (no escuro, `violeta-night-hover`). O foco ganha um anel de 3px em `violeta` com 2px de afastamento (no escuro, `violeta-night`). No aviso de Desfazer, que tem o fundo invertido, o anel usa a cor da página (`paper` / `night`; 16,2:1 e 17,6:1), porque o violeta ficaria abaixo de 3:1. O pressionado aplica `scale(0.98)` por 120ms.
- **No cartão principal:** "Registrar gasto" é branco com texto `bloco` (15,9:1), 52px de altura mínima, à direita do estado a partir de 1024px e em largura total abaixo disso. O hover vai para `bloco-suave`, e o foco de tudo o que está no cartão é um anel de 3px em `bloco-numero`. No primeiro saldo, "Começar" é o mesmo botão, em largura total em qualquer tela; na abertura de `/sobre`, é "Abrir o app", ao lado de "Ver com dados de exemplo", contornado: borda de 1px em `bloco-suave`, texto branco e hover em `bloco-trilho`. São os únicos botões brancos sobre o degradê; a faixa violeta do fim de `/sobre` tem o próprio par, com as cores de `sobre.css`.
- **Secondary:** fundo `violeta-tint` e texto `violeta-ink` (no escuro, `night-raised` e `violeta-night-ink`). Serve para ações de apoio ("Importar CSV", "Nova conta").
- **Ghost:** só texto em `violeta` com sublinhado no hover, para ações terciárias dentro de cartões.
- **Disabled:** opacidade de 0,45, com `aria-disabled` e motivo explicado em texto próximo. Nunca use um botão desabilitado sem dizer por quê.
- **Loading:** o rótulo é trocado por "Calculando…" junto de um spinner de 16px; a largura não muda.

### Selo de estado
O selo resume o fôlego em uma palavra e sempre tem ícone, rótulo e cor ao mesmo tempo.

| Estado | Ícone (Lucide, 16px, traço 2) | Rótulo | Cores (claro / escuro) |
|---|---|---|---|
| Folgado | `wind` | "Folgado" | `menta-tint` + `menta-ink` / `menta-night-tint` + `menta-night` |
| No limite | `gauge` | "No limite" | `ambar-tint` + `ambar-ink` / `ambar-night-tint` + `ambar-night` |
| Apertado | `triangle-alert` | "Apertado" | `coral-tint` + `coral-ink` / `coral-night-tint` + `coral-night` |

- **Shape:** pílula com padding de 6px 12px 6px 8px e 6px de espaço entre ícone e texto.
- **Acessibilidade:** o ícone tem `aria-hidden="true"`, porque o rótulo em texto é a informação. O selo nunca é só um ícone.
- **No cartão principal:** ícone de 20px, rótulo em peso 650 e a cor do estado no bloco (`bloco-folgado`, `bloco-limite`, `bloco-apertado`), sem a pílula de fundo. A frase vem embaixo, em branco. A versão em pílula continua em `/sobre`.
- O selo vem sempre seguido de uma frase de contexto em `body`, por exemplo: "No ritmo atual, o dinheiro acaba 4 dias antes do fim do mês."
- **Aviso de estimativa** (até 7 dias de dados; no cartão principal, em `bloco-suave`): na mesma linha do selo, como texto simples, sem pílula, para não parecer um segundo estado. Usa ícone `sprout` 14px, Figtree 13px peso 500 e o token `--estimativa` (a cor da ação: violeta no claro, 6,66:1; violeta-night no escuro, 7,40:1). O texto é "Estimativa com N dias de dados". Fica no mesmo `<p>` do selo, com uma vírgula `sr-only`, para o leitor de tela ler "Folgado, Estimativa com 3 dias de dados". Nunca compete com o número do dia.

### Cards / Containers
- **Corner Style:** `rounded.xl` (26px).
- **Background:** `surface` no claro e `night-surface` no escuro.
- **Shadow Strategy:** nenhuma (ver Elevation & Depth).
- **Border:** nenhuma.
- **Internal Padding:** `spacing.xl` (24px), ou 20px em Lançamentos e Ajustes abaixo de 1024px.
- **Cartões do Início e do exemplo no primeiro saldo:** 24px de respiro, sem sombra e sem borda, com o título dentro do cartão.
- **Cartões de Lançamentos e de Ajustes:** iguais aos do Início, com 20px de respiro abaixo de 1024px. Em Ajustes, cada seção é um cartão: título, texto de apoio, lista e, no fim, o botão da seção em largura total.
- **Formulário no lugar (Ajustes):** "Nova conta", "Nova meta" e "Nova categoria" (secundários) dão lugar ao formulário dentro do próprio cartão, embaixo da lista e separado por 1px em `line`. Ao editar, ele abre no lugar da linha. "Cancelar" fica ao lado de salvar; na edição, embaixo, com "Excluir" do outro lado. Abre com foco no primeiro campo, uma vez (voltar à tela com ele aberto não puxa o foco); salvar ou cancelar devolve o foco ao botão que o abriu. Nunca é um diálogo.
- **Cartão principal (Início, primeiro saldo e abertura de `/sobre`):** degradê do bloco, `rounded.xl`, 24px de respiro (40px em `/sobre` a partir de 1024px). É o único cartão com degradê (The One Purple Block Rule).
- **Aviso apertado:** fica dentro do cartão principal, depois de "Registrar gasto" (na tela e no DOM) e na largura toda do cartão, para o botão aparecer inteiro acima da pílula sem rolar: fundo `bloco-trilho`, cantos de 14px, título em `bloco-apertado`, texto branco e uma ação sublinhada ("Ver onde ajustar"). Ele nunca aparece sem um próximo passo.

### Inputs / Fields
- **Style:** fundo `surface`, borda de 1px em `line-strong` (4,0:1), `rounded.md`, 52px de altura mínima e rótulo `label` sempre visível acima do campo. Não use placeholder como rótulo.
- **Campo de valor:** usa teclado numérico (`inputmode="decimal"`), o prefixo "R$" fica fixo dentro do campo em `ink-muted` e o valor é formatado com `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })` ao perder o foco.
- **Campo de valor em destaque (Lançamentos e primeiro saldo):** é o que a tela pede. Caixa de 84px de altura mínima, cantos de 22px, fundo `paper` (`night` no escuro) e borda de 1px em `line-strong`. O rótulo "Valor" fica dentro, no alto; embaixo, "R$" em 20px `ink-muted` e o número em Bricolage 700, 40px, `ink`, na mesma linha de base. Valores longos encolhem até caber ("R$ 1.234.567,89" cabe em 360px), sem mudar a altura. A caixa inteira leva ao campo. Foco, erro, teclado e formatação são os do campo comum, e a tela só abre com o foco nele quando a pessoa vem por "Registrar gasto"; pelo menu, não, porque ela pode querer só ver o histórico. No primeiro saldo, sobre o cartão roxo: fundo `bloco-trilho`, borda, rótulo, "R$" e o "0,00" vazio em `bloco-suave`, número em `bloco-numero`, foco no anel de 3px em `bloco-numero` e erro (borda, ícone e mensagem) em `bloco-apertado`.
- **"Estou no negativo":** caixa de seleção de 20px, 4px abaixo dos dois campos de saldo (primeiro saldo e Ajustes), com a linha inteira clicável, em 48px. Existe porque o teclado decimal do iPhone não tem o sinal de menos; o sinal digitado também vale. No cartão roxo, texto em `bloco-texto` e marca em `bloco-numero`; em Ajustes, a cor da ação. Em Ajustes, volta desmarcada depois de salvar.
- **Lacunas da conta (`/sobre`):** campos-pílula dentro da frase, no cartão roxo: fundo `bloco-trilho`, borda de 1px em `bloco-suave`, "R$" em `bloco-suave` e valor em `bloco-numero`. O anel de 3px em `bloco-numero` fica na pílula inteira, e as pílulas de linhas seguidas não se encostam. No erro, borda, ícone e mensagem em `bloco-apertado`.
- **Data fora de 2000 a 2100:** "Confira o ano da data", no campo, com o foco nele (se o Valor também estiver errado, o foco vai para ele, que vem antes).
- **Rótulo ao lado:** só a Data de Lançamentos, com o rótulo à esquerda e o campo à direita. Se não couberem, o campo desce.
- **Gasto ou Entrada:** um controle só, numa pílula com fundo `paper` e 4px de respiro, em duas metades de 48px. A marca da escolhida tem fundo `violeta-tint`, texto `violeta-ink` e borda de 1px na cor da ação. É um grupo de rádio nativo; "Tipo" é a legenda, só para leitor de tela.
- **Aviso de salvo:** `circle-check` de 16px e o texto em `menta-ink`, embaixo de "Salvar", num lugar já reservado (`role="status"`). Com uma data que não é a de hoje, diz onde o lançamento ficou, porque a linha pode estar além das que aparecem: "Lançamento salvo em 03/11" ou, em outro ano, "Lançamento salvo em 30/11/2025". Gasto com data futura deste mês: "Lançamento salvo em 20/12. O valor fica reservado até lá." Em seguida vem o novo número do dia, com a mesma regra e as mesmas palavras do cartão principal: "Lançamento salvo. Ainda dá para gastar hoje R$ 17,46." Sem saldo informado, só "Lançamento salvo". O aviso sai assim que o número dele deixa de valer: ao editar, remover ou virar o dia. No celular, a página rola só o que falta para o aviso aparecer acima da pílula.
- **Focus:** a borda vira `violeta` com 2px e ganha anel externo de 3px em `violeta-tint`.
- **Error:** borda `coral-ink`, ícone `circle-alert` e mensagem em `coral-ink` abaixo do campo, ligada por `aria-describedby`. A cor nunca é o único sinal.
- **Disabled:** fundo `paper` e texto `ink-muted`.

### Navigation
Um único `<nav aria-label="Principal">`, com os mesmos destinos, na mesma ordem e com os mesmos ícones em todas as larguras. Ele muda de forma só por CSS, e nunca aparecem duas navegações ao mesmo tempo.

- **Pílula flutuante (< 1024px):** a 12px da borda de baixo (mais a safe area) e 16px dos lados, no máximo 560px, cantos de 26px, 5px de respiro interno e fundo `surface`. Itens de 54px de altura, com ícone de 18px sobre o rótulo `label`. Sombra no claro, borda de 1px em `night-line` no escuro.
- **Cabeçalho (≥ 1024px):** no topo da página, abaixo da faixa de exemplo, e rola com ela. A marca "grana" (Bricolage 750, 22px, na cor da ação) fica à esquerda, os botões de tema, à direita, e a pílula, centralizada na página: fundo `surface`, 5px de respiro, cantos de 999px, itens de 44px de altura mínima com ícone de 18px e rótulo ao lado. Sem avatar nem botão de ação.
- **Linha do topo (< 1024px):** a mesma marca à esquerda e os botões de tema à direita, numa linha de 44px nas três telas, 6px abaixo da borda ou da faixa de exemplo. Rola com a página. O espaço acima do título é menor (8px no Início, 16px nas outras telas) para compensar: no apertado, "Registrar gasto" continua inteiro acima da pílula em 390 × 844 e 360 × 740.
- **Botões de tema:** sol e lua (`role="group"`, "Tema"; "Tema claro" e "Tema escuro" com `aria-pressed`), 44 × 44px, ícone de 18px, 4px entre eles. O tema em uso tem fundo `violeta-tint` e ícone na cor da ação; o outro, `ink-muted`. A cor vem do CSS do tema, então o marcado já aparece certo na primeira pintura. A partir de 1024px ficam numa pílula igual à da navegação (`surface`, 5px de respiro); abaixo, sem fundo nem respiro. Tocar no tema em uso o fixa. O anel de foco é interno, como o da navegação. São 44px também com fonte grande, para a pílula continuar no centro.
- **States:** o inativo usa `ink-muted`; o ativo, a cor da ação sobre `violeta-tint` (6,1:1; no escuro, `violeta-night` sobre `night-raised`, 5,6:1), com `aria-current="page"`.
- **Ordem e teclado:** a ordem no DOM é link "Pular para o conteúdo" → aviso de falha ao salvar (quando há) → faixa de exemplo → navegação → tema → `#conteudo` (`main`). O link de pular só aparece com foco, numa pílula `violeta` no canto superior esquerdo, e leva o foco a `#conteudo`. O anel de foco dos destinos é interno, porque por fora ele cobriria o item vizinho; abaixo de 1024px, `scroll-padding-bottom` impede que o item focado pare atrás da pílula.
- **Zoom e fonte do usuário:** alturas da navegação e breakpoints são em `rem`, então crescem com o tamanho de fonte do navegador. Na pílula flutuante, o rótulo para de crescer em 6vw, para os três caberem no celular sem cortar nem quebrar. Testado com zoom de 125%, 150% e 200% e com fonte padrão nesses mesmos níveis (`e2e/zoom.spec.ts`).
- **Compensação:** abaixo de 1024px, o `main` reserva `7rem + safe area` embaixo para a pílula. Em Lançamentos, "Salvar" sempre pode ser rolado até ficar inteiro acima dela.

### Faixa de dados de exemplo
Fica no topo da página, acima do cabeçalho, enquanto o app mostra o exemplo: fundo `violeta-tint`, texto `violeta-ink` em `label`, ícone de frasco e "Começar com meus dados" sublinhado (alvo de 44px). O respiro é igual em cima e embaixo, mesmo quando o botão quebra para a segunda linha.
- **Lugar guardado:** antes de ler os dados, um script mostra a faixa vazia se o exemplo está aberto, para o cabeçalho não descer quando ela aparece.
- **Sem nada da pessoa:** "Começar com meus dados" apaga o exemplo e volta à primeira tela.
- **Botões, não links:** as três saídas mudam os dados, então são `<button>` que navegam para `/` (Ctrl+clique num link abriria outra aba e apagaria os dados nesta). A faixa some com o foco nela; o foco vai para `#conteudo`. Sair do exemplo fecha o aviso de Desfazer que estiver na tela, para ele não trazer nada do exemplo de volta.
- **Com algo da pessoa** (lançamento, CSV, conta fixa, meta, categoria, orçamento): a escolha abre na própria faixa, sem modal. O foco vai para "O que é seu neste exemplo: …". As ações são "Levar o que é meu" (pílula `violeta`, a única ação primária), "Começar do zero" (pílula contornada) e "Continuar no exemplo" (sublinhado, devolve o foco). O que é do exemplo sai nos dois caminhos, e o saldo do exemplo nunca vai junto.
- **Saldo em Ajustes:** número em destaque, não campo: o rótulo em cima e o valor em Bricolage 700, 32px, `ink`, embaixo. Valores longos encolhem até caber em 360px. O negativo leva o sinal, sem coral, e é lido como "negativo de". "Novo saldo" é um campo comum. No exemplo, o rótulo vira "Saldo do exemplo" e uma linha acima de "Atualizar saldo" avisa que informar o saldo encerra o exemplo, levando o que é da pessoa. Depois, uma região `role="status"` diz "Você saiu do exemplo. O que era seu continua aqui."

### Aviso de falha ao salvar
Faixa no topo das três telas enquanto o que a pessoa fez está só na tela, e não no aparelho. Mesma estrutura da faixa de exemplo, acima dela: fundo `coral-tint`, texto `coral-ink` em 14px peso 600, ícone `circle-alert` de 16px e ações sublinhadas com alvo de 44px.
- **Ações:** "Tentar de novo" e "Baixar cópia" (sem ela no exemplo). Se a cópia baixada não puder ser restaurada, a frase de Cópia de segurança entra embaixo do texto, na mesma região `alert`, até os dados mudarem.
- **Fica até resolver:** não tem botão de fechar nem prazo; sai quando uma gravação dá certo. Fica presa no topo ao rolar, longe da pílula, e o formulário de Lançamentos prende abaixo dela. Se passar de 40% da altura da janela (fonte muito grande, celular deitado), rola com a página. `scroll-padding-top` impede que o item focado pare atrás dela.
- **Texto:** "Não deu para salvar neste aparelho. Se você fechar o app agora, perde as últimas mudanças." Se "Tentar de novo" falha, vira "Ainda não deu para salvar. Libere espaço no aparelho e tente de novo, sem fechar o app." Fica numa região `role="alert"` sempre presente. Quando dá certo pelo botão, o foco vai para `#conteudo`.
- **Sem "salvo" falso:** enquanto isso, o aviso de salvo de Lançamentos vira `circle-alert` em `coral-ink`, "Este lançamento ainda não foi salvo.", com o número do dia de sempre.
- **Outra aba também mudou os dados:** o texto vira "Outra aba salvou mudanças, e as desta aba ainda não foram salvas. Escolha com quais ficar: as outras se perdem.", com "Ficar com as desta aba" e "Ficar com as da outra aba", além de "Baixar cópia". Nada é trocado antes da escolha.

### Item que sumiu em outra aba
O formulário aberto no lugar da linha fecha, e uma frase em 13px peso 600 `ink-muted` (`role="status"`) aparece embaixo do título da seção: "Esta conta não existe mais. Ela pode ter sido excluída em outra aba." O foco, se estava no formulário, vai para o título do histórico ou para o botão "Nova…" da seção. No primeiro saldo, se o saldo chega de outra aba com um valor já digitado, a tela não troca: o segundo cartão explica e oferece "Ficar com o saldo já informado".

### Número do dia (assinatura)
É quanto ainda dá para gastar hoje (cota do dia − gastos de hoje; fórmula no PRODUCT.md). A estrutura é um rótulo acima, em `body` e `bloco-suave`, o valor em `hero-number` (`bloco-numero`, verde-limão, nos dois temas) e, só quando ainda não houve gasto hoje, "/dia" em `label`.

No cartão principal, valor negativo ou zerado usa `bloco-apertado`; é o "coral" da tabela. A exceção é o R$ 0,00 de quando as metas levam o resto do mês: ele fica na cor normal (`bloco-numero`), porque guardar é escolha, não dívida.

| Situação | Rótulo | Valor |
|---|---|---|
| Sem gasto hoje | "Você pode gastar hoje" | cota do dia, com "/dia" |
| Já gastou hoje, ainda há cota | "Ainda dá para gastar hoje" | o que resta, sem "/dia", e abaixo a linha "dos R$ 26,09 por dia" |
| Cota usada exatamente | "Você já usou a cota de hoje" | R$ 0,00 em coral |
| Sobra menos de 1 centavo por dia, sem gasto hoje | "Sobra até o fim do mês" | o que sobra (ex.: R$ 0,20), sem coral, e abaixo "menos de R$ 0,01 por dia" |
| Passou da cota | "Você passou da cota de hoje em" | "−" + quanto passou, em coral |
| Contas maiores que o saldo | "Faltam para fechar o mês" | "−" + total que falta, em coral |

- **Regra do "/dia":** sem gasto hoje, o número **é** o R$ por dia e leva "/dia". Depois do primeiro gasto, ele vira o que sobra hoje dessa cota: sai o "/dia" e entra, abaixo do número, a linha "dos R$ X por dia" em `body` e `bloco-suave`, para a pessoa ver de onde o valor sai. A frase do leitor de tela acompanha ("Ainda dá para gastar hoje 14 reais e 19 centavos, dos 26 reais e 9 centavos por dia").
- **Tamanho:** `clamp(6rem, 31vw, 9.25rem)` até 1023px e `clamp(6.5rem, 11.5vw, 9.25rem)` a partir de 1024px. Valores longos ("R$ 1.234,56") encolhem conforme a quantidade de dígitos: o componente passa a largura do texto em `em` e o CSS limita a fonte à largura do cartão (`cqi`), então nada estoura em 360px. É o único display da tela.
- O "R$" fica a 0,32em, no topo, com o "−" junto dele; os centavos, a 0,45em, na linha de base.
- **Disponível zero ou negativo:** quando as contas do mês passam do saldo, o número mostra o **total que falta** (não um valor por dia), em `bloco-apertado`, com prefixo "−", sem o "/dia" e com o rótulo "Faltam para fechar o mês". Com disponível zero, o rótulo é "Seu dinheiro do mês acabou". O significado nunca depende só da cor.
- **Frase do estado sem dinheiro:** com contas, "As contas do mês já passam do seu saldo." ("As contas a pagar", com atraso) ou, se levam exatamente tudo, "As contas do mês levam todo o seu saldo." Sem contas, a frase fala do saldo e dá o próximo passo: "Seu saldo está em zero. Quando entrar dinheiro, registre em Lançamentos e o número muda." (ou "está no negativo").
- **Gastos agendados na frase:** quando são eles que passam do saldo, a frase diz: "Os gastos agendados já passam do seu saldo." ou "As contas do mês e os gastos agendados já passam do seu saldo." O aviso antes de guardar para uma meta segue a mesma regra ("Depois das contas e dos gastos agendados, sobram…").
- **Leitor de tela:** uma frase completa em texto oculto visualmente (`sr-only`), como "Você pode gastar hoje 87 reais e 40 centavos por dia" ou "Faltam 100 reais para fechar o mês", e os fragmentos visuais com `aria-hidden`. Não use `aria-label` em `<p>`, que o axe acusa como atributo proibido.
- **Atualização:** no Início, cada dígito rola do último valor mostrado até o novo (ver Movimento). Em `/sobre`, ele rola do zero uma vez, ao abrir a página; ao digitar, cruza com o novo num fade de 200ms.

### Régua de fôlego (assinatura)
É uma linha do tempo horizontal que vai de **hoje** (borda esquerda) até o **fim do mês** (borda direita). O preenchimento mostra até onde o dinheiro chega no ritmo de gasto atual (média dos últimos 30 dias). A largura do preenchimento é a cobertura (dias que o saldo cobre ÷ dias restantes do mês), limitada a 100% no trilho. Os limiares dos estados estão no PRODUCT.md.

- **Anatomia:** trilho de pílula com 16px de altura (`line` / `night-line`), preenchimento de pílula com a cor do estado e marca de fim, um traço vertical de 2×24px em `line-strong`, com ícone `calendar` e o último dia do mês ("31/12") embaixo. Embaixo da esquerda fica a legenda "hoje".
- **No cartão principal:** 18px de altura, trilho `bloco-trilho`, preenchimento na cor do estado no bloco e marca de fim de 26px em `bloco-suave`. Uma divisória de 2px na cor do bloco separa um dia do outro; com mais de 15 dias restantes, há uma por semana. A hachura do apertado é `bloco-apertado` sobre o trilho. As medidas da anatomia acima valem para `/sobre`.
- **Folgado:** o preenchimento `menta` ocupa a régua inteira e passa da marca de fim por uma ponta arredondada, com o texto "+6 dias de sobra" à direita.
- **No limite:** o preenchimento `ambar` termina na marca de fim ou logo antes dela. A legenda diz "sobram N dias" quando a cobertura passa de 100%, "faltam N dias" entre 90% e 100% (sem hachura, que é exclusiva do apertado) e "chega no fim do mês, sem sobra" quando é exatamente 100%.
- **Apertado:** o preenchimento `coral` termina antes da marca de fim. O trecho entre o fim do dinheiro e o fim do mês recebe um **hachurado diagonal** (`repeating-linear-gradient(135deg, coral 0 3px, transparent 3px 8px)` sobre `coral-tint`) e a legenda "faltam 4 dias" com ícone `triangle-alert`. O hachurado é o sinal que não depende de cor: em escala de cinza ou com daltonismo, o trecho descoberto continua visível.
- **Contraste:** o preenchimento fica ≥ 3:1 contra o trilho e contra o fundo nos dois temas (ver Colors). O trilho vazio não carrega informação.
- **Acessibilidade:** use `role="meter"` com `aria-valuemin="0"`, `aria-valuemax` igual aos dias restantes do mês, `aria-valuenow` igual aos dias cobertos e `aria-valuetext` em frase ("Seu dinheiro cobre 22 de 26 dias. Apertado: faltam 4 dias."). O selo de estado e a frase de contexto aparecem logo abaixo, em texto real.
- **Movimento:** no Início, ver a seção Movimento. Em `/sobre`, os três exemplos são parados.

### Gráficos (Início)
Desenhados em SVG no próprio componente, sem biblioteca. Vêm sempre depois da régua, que continua sendo o único gráfico com cor de estado.

- **Cor:** só `serie`, a cor da ação e neutros. Nada de cor por categoria, nem menta, âmbar ou coral.
- **Barras de "Onde mais foi este mês":** 8px de altura em `serie`, embaixo do texto de cada categoria, da coluna do nome até o fim do valor. **Com orçamento**, a barra mostra quanto dele foi usado, sobre um trilho em `line` que vale o orçamento inteiro, e para em 100%: R$ 199,10 de R$ 220,00 enche 90%. **Sem orçamento**, não há trilho: a barra compara com a maior categoria do mês, que vale 100%. Mínimo de 4px, começo reto, ponta com cantos de 4px. A animação usa a mesma proporção. É decorativa (`aria-hidden`), porque o valor e o orçamento estão escritos; por isso o preenchimento pode ficar em 2,79:1 contra o trilho (2,86:1 no escuro).
- **"Seu mês, dia a dia":** dois gráficos no mesmo eixo de dias, do dia 1 ao último, cada um com a própria escala. Nunca dois eixos verticais no mesmo gráfico.

| Parte | Desenho |
|---|---|
| Saldo (em cima, 160px; 130px abaixo de 1024px) | linha de 2,5px na cor da ação, com preenchimento a 10% até o zero |
| Gastos (embaixo, 92px; 74px) | uma coluna por dia em `serie`: 68% do espaço do dia, até 20px, 4px de canto no topo |
| Média | linha de 1,5px em `ink`, sobre os dias com dados |
| Previsão | tracejado de 2px (4 5) na cor da ação, de hoje em diante, com o rótulo "previsão" a partir de 1024px |
| Dia escolhido | faixa em `violeta-tint` nos dois gráficos, coluna na cor da ação e ponto de raio 6px com anel de 2,5px na cor do cartão |
| Grade | 3 ou 4 linhas em `line`, em reais redondos; com saldo negativo, a escala desce e a linha do zero vai para `line-strong` |

- **Textos:** 13px em `ink-muted`; "Saldo", "Gastos" e "hoje", em `ink`. Valores sem centavos e, a partir de R$ 10.000, "R$ 12 mil". No eixo, os dias 1, 10, 20, hoje e o último (sem o último abaixo de 1024px). O que encosta em "hoje" some. Tudo cresce com a fonte do usuário, e a altura é reservada em `rem` antes de desenhar.
- **Dados:** o gasto do dia é o do dia a dia, o mesmo de "Onde mais foi este mês". O saldo de hoje é o da régua, e os dias anteriores desfazem o que veio depois, só do que esse saldo já conta. Um lançamento com data futura só aparece no dia dele, e o que nunca mexe no saldo (CSV, "Já tinha saído do saldo") não muda a linha depois do dia em que o saldo foi informado; a conta atrasada que "já tinha saído do saldo" não muda a linha em dia nenhum, porque o app não sabe quando o dinheiro saiu. É a mesma regra do número (PRODUCT.md › Lançamento com data futura). A linha começa no primeiro dia com dados.
- **Previsão:** usa os números da régua, para nunca a contradizer. Se o dinheiro não chega ao fim do mês, a reta para no zero, no dia em que ele acaba; se chega, vai até o último dia, já sem o que ainda vence. Não aparece sem ritmo, sem dinheiro disponível, no último dia do mês ou quando o dinheiro acaba hoje.
- **Escolher o dia:** mouse ou toque em qualquer altura do painel; arrastar para os lados troca o dia, e a página continua rolando na vertical (`touch-action: pan-y`), sem mudar o dia escolhido. Sem o mouse, volta para hoje; no toque, fica. Só dias com dados. No teclado é um `slider` "Dia do mês", com setas, Home e End.
- **Leitura:** dia, até 2 nomes ("e mais 3"), "Gastou" e "Saldo" em 20px, `tnum`. Os nomes ficam numa linha só, para a altura não mudar de um dia para o outro. Fica à direita do título quando o cartão tem 54rem ou mais; senão, embaixo dele.
- **Leitor de tela:** o SVG é `aria-hidden`; o `slider` diz o dia, o gasto e o saldo ("negativo de R$ 46,90", porque o "−" pode não ser lido), e uma tabela oculta lista todos os dias.
- **Movimento:** o gráfico se desenha uma vez, ao entrar na tela (ver Movimento). A faixa e o ponto mudam de lugar em 160ms, só na troca de dia; com `prefers-reduced-motion`, na hora.
- **Sem lançamento no mês:** só o título e uma frase, sem eixo vazio.

### Categoria (Fase 3)
- **Ícone de categoria:** quadrado de 40px com cantos de 14px nas listas (lançamentos, "Onde mais foi este mês" e Ajustes › Categorias, com a prévia do formulário), e círculo de 32px no resto, com o fundo `cat-*-tint` e o ícone Lucide em `cat-*` (tinta). É sempre decorativo (`aria-hidden`), e o nome vem escrito ao lado. Entradas, que não têm categoria, usam a mesma forma com "+" em menta; pagamentos de conta fixa, um `calendar-check` em `ink-muted` sobre `paper`, com o texto "Conta fixa".
- **"Ainda vence este mês" vazio:** `calendar-check` num quadrado de 48px (cantos de 16px) com a tonalidade e a tinta de folgado, "Tudo pago este mês" em destaque e a frase embaixo.
- **Conta a pagar (Início):** nome com o vencimento embaixo, em `label` `ink-muted`, valor e "Marcar como paga" à direita. No mês atual, "vence dia 30" e, depois do vencimento, "venceu dia 30". Atraso de mês anterior vem primeiro, do mais antigo ao mais novo, com "Atrasada: venceu em 30/12" (com o ano a partir de um ano de atraso) e duas ações embaixo, como a linha da meta: "Já tinha saído do saldo" (`ink-muted`) e "Marcar como paga" (fantasma). Com atraso, o título da seção vira "Ainda falta pagar". Sem coral nem selo: o atraso é dito em texto. O nome acessível de cada ação traz a conta e o vencimento. Ao marcar, o foco vai para o título da seção, também pelo teclado, e o aviso oferece Desfazer (cada Tab renova os 6 segundos dele, porque há outros cartões no caminho): ""Aluguel" de dezembro marcada como paga" ou ""Aluguel" de dezembro quitada. Seu saldo não mudou."
- **Lançamentos por dia:** "Últimos lançamentos" e o histórico agrupam por dia, com o título em `label` `ink-muted`: "Hoje, 27/12", "Ontem, 26/12" e, nos demais, só a data. No histórico, outro ano leva o ano: "30/11/2025". A linha nunca repete a data.
- **Linha de lançamento (histórico):** ícone, descrição com a categoria embaixo, valor à direita e o botão de remover, com 64px de altura mínima. 20px entre um dia e outro; dentro do dia, 1px em `line`. A descrição quebra a linha, sem reticências; o valor nunca quebra. Com fonte muito grande, o valor desce para baixo do nome. A linha inteira, menos a lixeira, é um botão ("Editar Café, R$ 7,50"), com fundo `paper` ao passar o mouse.
- **Editar lançamento (histórico):** o formulário abre no lugar da linha, com os campos do registro e o valor num campo comum, porque o número em destaque é um só por tela. Um aberto por vez. Pagamento de conta fixa e valor guardado para meta mostram o resumo da linha e só "Valor" e "Data"; a data do guardado fica no mesmo mês, e a do pagamento vai até o fim do mês atual ("Escolha uma data até 31/12: a conta já está marcada como paga", no campo, com o foco nele). "Salvar alterações" e "Cancelar"; Escape também cancela. O foco volta para a linha, no dia em que ela estiver. Se ela saiu de vista, vai para o título "Histórico", e a frase logo abaixo diz onde está: "Salvo em Lazer. O histórico está mostrando só Comida." ou "Lançamento salvo em 08/11. Para ver, toque em "Mostrar mais antigos".".
- **Conta fixa (Ajustes):** linha como a do histórico: `calendar-check` no quadrado neutro de 40px, nome com "dia 12" embaixo, valor à direita e "Editar", com 64px de altura mínima. "Nova conta" e "Editar" abrem o formulário no lugar; a partir de 1024px, "Valor" e "Dia do vencimento" ficam lado a lado. Na edição, uma frase em `ink-muted` diz a que ela se aplica: "A mudança vale para o que ainda não foi pago, inclusive atrasos. O que já foi pago fica como está." "Excluir conta" é texto em `ink-muted`, dentro do formulário, com Desfazer. "Já paguei este mês" só aparece ao criar.
- **Remover (histórico e contas fixas):** só o ícone `trash-2` de 18px em `ink-muted` (`ink` no hover), sempre visível, com área de 48 × 48px e nome acessível ("Remover Café"). Nunca coral. O ícone, e não a área de toque, alinha com a borda do conteúdo.
- **Tamanho do histórico:** os 20 mais recentes, completando o último dia. "Mostrar mais antigos" (fantasma) traz mais 20 e leva o foco ao primeiro item novo; some quando acaba. É só o que aparece: cálculos e CSV usam tudo.
- **Seletor de categoria (registro):** fileira de pílulas (ícone de 32px + nome, 44px de altura mínima), todas visíveis, num grupo de rádio nativo (as setas trocam a escolha). A marcada tem a borda dupla em `acao` e o fundo `secundario-fundo`, como as opções de Tema. Fica depois da Descrição: a categoria sugerida pela descrição aparece marcada logo abaixo, com "Sugerida: …" na linha do rótulo, à direita (região `aria-live`, lida como "Categoria sugerida: …"), e ", sugerida" no nome acessível da pílula. A frase usa uma linha que já existe: não move o formulário nem reserva vão. Tocar na opção já marcada vale como escolha.
- **Onde mais foi este mês (Início):** lista em cartão com as 3 maiores categorias do mês. Cada linha mostra ícone, nome, valor (Figtree semibold, `tnum`) e "N% dos gastos" em `ink-muted`, e leva ao histórico filtrado ("Gastos em Comida, de todos os meses"). Abaixo do título, "Sem contar as contas fixas." diz sobre o que é a porcentagem. Embaixo, uma barra em `serie` mostra quanto do orçamento foi usado ou, sem orçamento, compara com a maior categoria (ver Gráficos). Sem número em display. "Ver todas as categorias" abre o resto no lugar (`aria-expanded`). Vem depois de "Ainda vence este mês"; a partir de 1024px, embaixo dela, à direita do cartão principal.
- **Gerenciar (Ajustes):** lista com "Editar"; o formulário abre no lugar da linha (sem diálogo), com prévia, grade de 24 ícones (44px, com nome acessível) e os 5 tons com o nome escrito. Excluir usa o toast de Desfazer: "Lazer excluída. 12 gastos foram para Outros." "Excluir categoria" é texto em `ink-muted`, nunca coral (The Quiet Brand Rule). O foco vai para o "Editar" vizinho ou, pelo teclado, para "Desfazer".
- **Posição do toast (Desfazer):** abaixo de 1024px, no centro, acima da pílula de navegação. A partir de 1024px, alinhado à direita, na borda do conteúdo (1200px com margem de 32px), a 32px da borda de baixo: não encosta no formulário de Lançamentos. Se outra aba restaurar uma cópia, o aviso fecha: o item que ele devolveria é dos dados de antes.
- **Texto do toast:** quebra a linha, nunca vira reticências. Uma descrição escrita pela pessoa é encurtada no próprio nome (40 caracteres), para "removido" continuar visível.

### Orçamento (Fase 4)
- **Frase no Início:** a segunda linha da categoria em "Onde mais foi este mês" vira "de R$ 200,00", "Indo rápido: já foi 84% de R$ 200,00" (`chevrons-right`, `ink-muted`) ou "Passou R$ 8,30 do orçamento de R$ 90,00" (`arrow-right-from-line`, coral `-ink`, semibold). A barra da linha mostra a parte usada, sobre um trilho, sempre em `serie`: a gravidade fica no texto. Categoria com aviso entra na lista mesmo fora das 3 maiores.
- **Cartão no histórico filtrado:** vem antes do cartão do histórico, que traz "Gastos em Comida, de todos os meses" e "Ver todos os lançamentos" logo abaixo do título. Título "Comida em dezembro" (`h2`), "R$ 142,40 de R$ 200,00", a barra e a frase, com "Mudar orçamento" (fantasma). Sem orçamento, só "Definir orçamento", ao lado de "Ver todos os lançamentos". O campo abre no lugar, com foco, e a referência do mês anterior como dica; salvar ou cancelar devolve o foco ao botão. "Tirar orçamento" tem Desfazer.
- **Barra do orçamento:** medidor com marca de referência, 6px de altura e cantos de 2px. Trilho `linha`, preenchimento `texto-suave`, traço de hoje em `texto` com 2px, passando 4px acima e abaixo da barra, com contorno de 2px na cor do cartão (sobre o preenchimento o traço sozinho teria 2,70:1). "hoje" acima do traço e "01/12 … 31/12" abaixo, ocultos do leitor de tela; o `aria-valuetext` diz "142 reais e 40 centavos de 200 reais. Já passaram 19 dos 31 dias do mês." Acima de 100%, a barra fica cheia.
- **Palavras proibidas no orçamento:** folgado, no limite, apertado, fôlego, cobertura e "limite".

### Meta de economia (Fase 5)
- **Ajustes:** seção "Metas de economia" depois de Contas fixas. Cada meta mostra o nome, "R$ 100,00 por mês · falta guardar este mês" (ou "guardado" / "pulado este mês") e o progresso: com alvo, "R$ 450,00 de R$ 3.000,00" e uma barra neutra como a do orçamento, sem traço; sem alvo, "R$ 450,00 guardados até agora" ou "Nada guardado ainda" em `ink-muted`. "Nova meta" abre o formulário no lugar (nome, quanto guardar por mês, quanto quer juntar, "Já guardei este mês"). "Excluir meta" é texto em `ink-muted`, com Desfazer.
- **Início:** só com meta pendente. A linha "Guardar para Viagem · meta de economia" entra em "Ainda vence este mês", depois das contas, com "Pular este mês" (texto em `ink-muted`) e "Marcar como guardado" (fantasma).
- **Histórico:** cofrinho (`piggy-bank`) em `ink-muted` sobre `paper` e "Meta", como a conta fixa.

### Cópia de segurança (Ajustes)
Um cartão, antes de "Planilha (CSV)": "Baixar cópia" (`download`) e "Restaurar cópia" (`file-up`), secundários, lado a lado a partir de 1024px. Uma linha em 14px `ink-muted` avisa que o arquivo mostra os gastos da pessoa. No exemplo, "Baixar cópia" fica desabilitado, com o motivo embaixo.
- **Confirmação no lugar:** o arquivo aceito troca os dois botões pela pergunta "Restaurar a cópia de 20/11/2026?" (recebe o foco) e por duas caixas `paper` com cantos de 14px, "Na cópia" e "Aqui, hoje", lado a lado (empilham com fonte muito grande). Embaixo: "Baixar cópia do que está aqui" (secundário), "Restaurar esta cópia" (primário) e "Cancelar" (fantasma, devolve o foco). Nunca é um diálogo.
- **Depois:** a frase em `menta-ink` e "Desfazer" (fantasma) ficam no cartão, sem prazo, enquanto nada mudar. Se algo mudar, aqui ou em outra aba, uma linha diz que não dá mais para desfazer.
- **Cópia com problema:** o arquivo é baixado, mas, no lugar de "Cópia pronta", `circle-alert` e a frase em `coral-ink`: "A cópia foi baixada, mas não poderá ser restaurada. A data de "Feira", de R$ 50,00, está errada: 15/12/20266. Corrija em Lançamentos e baixe de novo." Sai quando os dados mudam.
- **Arquivo recusado:** `circle-alert` e o motivo em `coral-ink`, terminando com "Nada mudou aqui."

### Dados ilegíveis
Tela inteira no lugar do app quando o que está gravado não pode ser lido. De cima para baixo: "Tentar de novo" (primário); um cartão com o que cada arquivo recupera (a cópia, tudo, ali mesmo; o CSV, só os lançamentos, em Ajustes, depois de apagar os dados) e "Restaurar cópia", com a mesma confirmação de Ajustes; "Baixar os dados com problema" (o texto gravado, como está); e "Apagar dados deste navegador". Ao apagar, a confirmação traz de novo o botão de baixar, antes de "Apagar e começar do zero".

### Tema (Ajustes)
A última seção da tela: um cartão com um grupo de rádio em pílulas separadas; a marcada tem borda na cor da ação e fundo `violeta-tint`. A partir de 1024px, as três ficam numa linha, com "Igual ao aparelho" mais larga (com fonte muito grande, quebram). Abaixo disso, ela ocupa a linha de cima; "Claro" e "Escuro", a de baixo. Muda o cabeçalho na hora, e o contrário também. É o caminho para voltar a seguir o aparelho.

### Capturas e ícone
- **Capturas (`/sobre` e README):** telas reais do app com os dados de exemplo num dia 15 de dezembro, densidade 2, nos dois temas, sem a faixa de exemplo; a legenda diz que são dados de exemplo. Em `/sobre` aparece a do tema em uso, e só ela é baixada. Moldura de 1px em `line`, cantos de 22px, sem sombra e sem desenho de aparelho. O texto alternativo descreve o que se vê. Quando o app mudar, elas são refeitas (README › Apresentação).
- **Imagem de compartilhamento (1200 × 630):** a abertura de `/sobre` no tema claro, com os textos maiores e sem botões, nota nem tema, para ser lida pequena.
- **Ícone:** o "g" da Bricolage Grotesque 800 no corte da marca (`opsz` 24), branco sobre `violeta`, centralizado pelo desenho da letra e não pela linha de base. Ocupa 64% da altura; no maskable, 50%, inteiro no círculo dos 80% centrais.

## Movimento
O movimento conta o que mudou: o Início se apresenta uma vez e, depois, só se mexe o que a pessoa mudou. Tudo usa CSS e as APIs do navegador, sem biblioteca, em `src/lib/movimento/`.

- **Curva:** uma só, no token `--curva`: `cubic-bezier(.22, 1, .36, 1)`. A exceção é o círculo do tema.
- **O que se anima:** `transform`, `opacity`, `clip-path`, `filter` e o traço do SVG. Nada muda de lugar no layout, e todo botão funciona durante a animação. A exceção é a luz do cartão principal, que muda o centro do gradiente e repinta só esse cartão.
- **Entrada:** uma vez por carregamento da página, na primeira vez que o Início aparece com dados. Voltar de outra tela não repete nada. Como o Next mantém a tela montada e escondida, as animações são disparadas por efeito, e não por classe CSS, que recomeçaria a cada volta.

| Elemento | Movimento | Tempo |
|---|---|---|
| Cartões | opacidade de 0 a 1 e subida de 14px, na ordem do DOM; a partir de 1024px, com desfoque de 8px que some | 500ms, 70ms entre um e outro |
| Régua | cresce da esquerda | 700ms, depois de 250ms |
| Barras das categorias | crescem da esquerda | 600ms, 90ms entre elas |
| Linha do painel | desenha do dia 1 até hoje | 900ms |
| Colunas do painel | sobem da base | 500ms, 20ms entre os dias |
| Área, média, previsão e ponto | aparecem depois da linha e das colunas | 300ms |

- **Ao rolar:** só as barras e o painel esperam entrar na tela, uma vez cada. Começam com 48px à vista (128px abaixo de 1024px, por causa da pílula). Se não der para detectar, já aparecem prontos.
- **Número do dia:** cada dígito rola na vertical em 700ms, com 50ms entre eles; o "R$" fica parado. Na entrada sai do zero; depois, do último valor que o Início mostrou, guardado só em memória. O tamanho já é o final desde o começo, a cor muda em 200ms, e o rótulo e a frase mudam na hora. Cada caractere parte do lugar que tinha no número anterior (na entrada, no número só com zeros) e desliza até o final na mesma curva. Como o "1" tem metade da largura dos outros, a casa reserva o espaço do dígito que está passando, e nenhum cobre o vizinho, a vírgula ou o "R$" (`casas.ts`). Se o valor mudar no meio, a rolagem continua de onde está. O texto real fica sempre no DOM com o valor final; a camada que rola sai ao terminar.
- **Depois de registrar:** de 1 a 3 lançamentos salvos no formulário entram em "Últimos lançamentos" vindo 16px da esquerda, em 500ms. CSV, exemplo e Desfazer não animam linhas. A régua e as barras vão do tamanho anterior ao novo em 500ms.
- **Lançamentos:** a tela não tem animação de entrada. Ao salvar, só a linha nova chega ao histórico, vindo 16px da esquerda com opacidade, em 500ms; remover não anima. A marca de Gasto/Entrada desliza em 200ms na mesma curva, e o aviso de salvo aparece com opacidade em 200ms.
- **Ajustes:** a tela não tem animação de entrada. O formulário que abre no lugar aparece com opacidade e 8px de subida, em 200ms; fechar não anima, e voltar à tela com ele aberto não repete.
- **Apresentação (`/sobre`):** só o número se mexe. Ao abrir a página, ele rola do zero até o valor, com a rolagem do Início, uma vez; ir ao app e voltar não repete, e a memória é separada da do Início. Ao digitar, é um fade de 200ms. Os cartões não têm entrada, e a luz não segue o mouse.
- **Luz do cartão principal:** só no Início e só com mouse, o centro da luz segue o ponteiro com 600ms de suavização e volta para (88% 0%) ao sair. As cores não mudam.
- **Troca de tema:** o tema novo se abre num círculo a partir do centro do botão, em 550ms com `cubic-bezier(.65, 0, .35, 1)`. Sem suporte do navegador, troca na hora.
- **`prefers-reduced-motion: reduce`:** sem entrada, rolagem de número, linha chegando, formulário subindo, marca deslizando, luz nem círculo. Tudo aparece no estado final; só mudanças de cor e opacidade continuam.

## Do's and Don'ts

### Do:
- **Do** abrir a tela principal com o número do dia e a régua de fôlego, nessa ordem, antes de qualquer lista ou gráfico.
- **Do** comunicar cada estado com quatro sinais juntos: ícone (`wind`, `gauge`, `triangle-alert`), rótulo em texto, cor e, no apertado, o hachurado.
- **Do** usar as variantes `-ink` para todo texto colorido no tema claro e as variantes `-night` no escuro.
- **Do** formatar todo valor em BRL com `Intl.NumberFormat('pt-BR')` e números tabulares em listas.
- **Do** acompanhar todo "apertado" de um próximo passo concreto ("Ver onde ajustar", "Mover conta de data").
- **Do** testar cada tela nova nos dois temas e em escala de cinza antes de dar por pronta.

### Don't:
- **Don't** usar vermelho em nenhum lugar: alerta é coral (The Coral Rule).
- **Don't** colocar texto sobre os preenchimentos `menta`, `ambar` ou `coral` no tema claro.
- **Don't** usar degradê fora do cartão principal, nem um segundo botão branco (The One Purple Block Rule).
- **Don't** usar gradientes etéreos, ondas de respiração, ilustrações de pessoas meditando ou tons pastel lavados. Fôlego aqui é dinheiro, não mindfulness.
- **Don't** colocar dois números em Bricolage de display na mesma tela (The One Loud Number Rule).
- **Don't** usar caixa alta em rótulos ou botões.
- **Don't** pintar botões de menta, âmbar ou coral: só o violeta chama para ação (The Quiet Brand Rule).
- **Don't** mostrar a régua sem o selo e a frase em texto logo abaixo.

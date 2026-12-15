# Fase 2: layout responsivo — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** fazer o grana.app funcionar bem de 390 a 1440 px. No celular continua a barra inferior; no desktop entra a navegação lateral e uma grade de duas colunas, e o número do dia e a régua seguem no centro.

**Architecture:** só CSS (Tailwind, mobile-first), sem `matchMedia` em JS: um único `<nav>` muda de forma por breakpoint, então não há troca de componente, não há erro de hidratação e o landmark é sempre um só. O layout de cada tela ganha classes `md:`/`lg:`/`xl:` a partir de constantes compartilhadas em `estilos.ts`. Testes de layout real (posição da navegação, overflow, axe por breakpoint) rodam no Playwright contra o build de produção; os testes de comportamento continuam no Vitest/jsdom.

**Tech Stack:** Next.js 16.5.1 (App Router), React 19.3, Tailwind 4.3, Vitest 5 + Testing Library, **novo:** `@playwright/test` + `@axe-core/playwright` (devDependencies).

**Spec:** [PRODUCT.md](../../../PRODUCT.md), [DESIGN.md](../../../DESIGN.md) e o item "Fase 2" do roadmap em [2026-12-08-fase-1-mvp.md](2026-12-08-fase-1-mvp.md). O DESIGN.md hoje diz "no desktop, o app continua sendo uma coluna de celular centrada"; esta fase substitui essa regra, e cada task atualiza a seção do DESIGN.md que muda.

---

## Decisões de UX (ui-ux-pro-max)

Regras consultadas: `breakpoint-consistency`, `mobile-first`, `adaptive-navigation`, `navigation-consistency`, `avoid-mixed-patterns`, `fixed-element-offset`, `line-length-control`, `container-width`, keyboard order + skip link.

### Breakpoints

| Nome | Largura | Navegação | Conteúdo |
|---|---|---|---|
| base | < 768 (referência: 390) | barra inferior (igual à Fase 1) | uma coluna, máx. 480px, margem 24px |
| `md` | ≥ 768 | barra inferior | uma coluna, máx. 560px, margem 32px |
| `lg` | ≥ 1024 | **trilho** lateral de 88px (ícone sobre rótulo, como a barra inferior girada) | duas colunas: `30rem` + resto, espaço 48px, margem 48px |
| `xl` | ≥ 1440 | **lateral** de 248px (marca "grana" + itens em linha) | duas colunas: `35rem` + resto, espaço 80px, conteúdo máx. `68rem` |

- `xl` passa a ser 1440: `--breakpoint-xl: 90rem` no `@theme` do `globals.css` (hoje nenhuma classe `xl:` é usada). `sm` 640 fica como está.
- Por que trilho em 1024 e lateral só em 1440: com uma lateral de 248px, sobram 776px em 1024 e a coluna da direita teria ~230px. Com o trilho, a coluna da esquerda tem **exatamente 480px, a coluna do celular**, e a da direita, 312px.
- Em 1024 e 1440 a coluna da esquerda é a "coluna-âncora": a mesma sequência do celular, na mesma ordem.

### Navegação

- **Uma** `<nav aria-label="Principal">`, com os mesmos 3 destinos, a mesma ordem e os mesmos ícones em todas as larguras (`navigation-consistency`). Ela troca de forma só por CSS; nunca aparecem duas navegações ao mesmo tempo (`avoid-mixed-patterns`).
- **Ordem no DOM:** link "Pular para o conteúdo" → `<nav>` → `<div id="conteudo">` com aviso de demo + `<main>`. A ordem do Tab acompanha a ordem visual na lateral; no celular, o link de pular evita passar pela barra. O link de pular só aparece com foco.
- **Ativo:** `aria-current="page"`, com pílula `lavanda-tint` (no escuro, `lavanda-night-tint`). Na barra e no trilho a pílula fica atrás do ícone; na lateral ela cobre a linha inteira (48px de altura).
- **Compensação:** abaixo de `lg`, o `main` mantém `pb-[calc(7rem+env(safe-area-inset-bottom))]`; em `lg+` vira `pb-16`, e o wrapper `#conteudo` ganha `lg:pl-[88px] xl:pl-[248px]`.
- **Toast de desfazer:** abaixo de `lg`, fica acima da barra (como hoje). Em `lg+`, fica a `bottom-8`, centralizado na área de conteúdo, com o mesmo deslocamento à esquerda da navegação.
- **z-index:** navegação `z-10`, toast `z-20`, link de pular `z-30`.

---

## Como a identidade Fôlego cresce (frontend-design)

O risco em tela grande é o reflexo de dashboard: KPIs em cartões iguais, gráficos de categoria, uma grade de blocos. O grana.app tem **uma** pergunta ("quanto posso gastar hoje e até onde isso vai?"), e a tela grande deve dar mais ar a essa resposta, não mais respostas. Três princípios valem para as duas opções:

1. **The One Loud Number Rule continua valendo.** O número cresce (`lg` 6,5rem, `xl` 7,5rem) e segue sendo o único Bricolage de display. Nada de número grande para saldo, gasto do mês ou média.
2. **O papel respira, os cartões não se multiplicam.** O número e a régua ficam direto no fundo papel, sem cartão. Só as listas (contas, lançamentos) usam superfície, como no celular, e cada lista é um bloco só. Não existem cartões de métrica.
3. **A lateral é discreta.** Ela tem o mesmo fundo de superfície da barra inferior, o divisor `line` e a marca "grana" em Bricolage 700 1,25rem `berinjela` (no escuro, `night-text`). Não tem avatar, botão de ação nem rodapé de "upgrade".

O "Últimos lançamentos" (5 mais recentes + link "Ver todos os lançamentos") entra no Início **só em `lg+`**. No celular, o Início continua igual ao da Fase 1 (`content-priority`).

### Opção A: "Coluna-âncora"

A coluna do celular vira a coluna da esquerda, intacta. A direita é a margem de apoio, com o que vence e o que já foi lançado.

```
1440 ─────────────────────────────────────────────────────────────────────────────
│ grana          │                                                                 │
│                │  Seu fôlego                         Ainda vence este mês        │
│ (⌂) Início     │                                     ┌───────────────────────┐   │
│  ≡  Lançamentos│  Você pode gastar hoje              │ Aluguel     R$ 900,00 │   │
│  ⚙  Ajustes    │  R$ 87,40 /dia                      │ vence dia 20  Marcar… │   │
│                │  (Bricolage 7,5rem, no papel)       │ Internet     R$ 99,90 │   │
│                │                                     └───────────────────────┘   │
│                │  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░│ 31/12                                │
│                │  hoje                               Últimos lançamentos         │
│                │  (◐ No limite)                      ┌───────────────────────┐   │
│                │  No ritmo atual, faltam 2 dias…     │ Mercado  hoje −R$ 42  │   │
│                │                                     │ Uber     ontem −R$ 18 │   │
│                │  [   Registrar gasto   ]            │ …        (5 itens)    │   │
│                │                                     │ Ver todos os lançam.  │   │
│                │   ←── 35rem (560px) ──→  ← 80 →     └───────────────────────┘   │
──────────────────────────────────────────────────────────────────────────────────
1024: trilho de 88px (ícone sobre rótulo) │ coluna 480px │ 48px │ coluna 312px
```

- **O que muda no código:** o `<main>` do Início vira uma grade `lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,35rem)_minmax(0,1fr)]`; a régua fica na largura da coluna-âncora (480/560px).
- **Ganho:** o celular é literalmente a mesma tela, então não há risco de divergência. É o menor diff, e o DESIGN.md só precisa trocar a regra de layout.
- **Custo:** em 1440 a régua tem 560px; a tela grande não ganha informação nova, só organização.

### Opção B: "Horizonte"

A régua vira o horizonte da tela: atravessa toda a largura do conteúdo e, com esse espaço, passa a mostrar os dias do mês e quando cada conta vence.

```
1440 ─────────────────────────────────────────────────────────────────────────────
│ grana          │  Seu fôlego                                                     │
│                │                                                                 │
│ (⌂) Início     │  Você pode gastar hoje               (◐ No limite)              │
│  ≡  Lançamentos│  R$ 87,40 /dia                       No ritmo atual, faltam     │
│  ⚙  Ajustes    │                                      2 dias antes do fim do mês. │
│                │                                      [ Registrar gasto ]         │
│                │                                                                 │
│                │  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░│             │
│                │  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |         │
│                │  hoje         ◆ Aluguel 20      ◆ Internet 25           31/12    │
│                │  ←──────────── régua na largura do conteúdo (~1088px) ────────→  │
│                │                                                                 │
│                │  Ainda vence este mês           Últimos lançamentos             │
│                │  ┌──────────────────────┐       ┌──────────────────────┐        │
│                │  │ …                    │       │ …                    │        │
──────────────────────────────────────────────────────────────────────────────────
```

- **O que muda no código:** uma variante larga de `ReguaFolego`, com marcas de dia (1px `line-strong`) e marcadores de vencimento (losango + nome + dia, `aria-hidden`, já que a lista repete a informação em texto), mais um cabeçalho em duas colunas (número | selo, frase e ação).
- **Ganho:** é a opção mais própria do grana.app; a tela grande passa a mostrar *quando* o fôlego aperta.
- **Custo:** muda a semântica da régua (que hoje é só cobertura), cria um componente novo com testes próprios e contraria o DESIGN.md atual ("não estique a régua"). Com 6+ contas, os rótulos se sobrepõem e é preciso decidir como agrupar. No celular a régua continua simples, então o desktop mostra algo que o celular não mostra.

**Recomendação: Opção A.** Ela cumpre o roadmap ("número do dia e régua à esquerda; contas do mês e últimos lançamentos à direita") sem mudar o que a régua significa. Os marcadores de vencimento da B são uma boa ideia de produto, mas valem para o celular também; por isso cabem melhor numa fase própria do que num trabalho de layout.

> **Decisão (15/12/2026):** o dono do produto escolheu a **opção A**. A ideia da B virou a issue #7. Depois da Task 3, parar e enviar os prints do Início em 1024 e 1440, nos dois temas, para revisão.

---

## Global Constraints

- Abaixo de 768px, nenhuma tela muda visualmente em relação à Fase 1. A exceção é o link "Pular para o conteúdo", que só aparece com foco. Os prints de 390px "antes" e "depois" devem ser iguais.
- Só CSS para trocar o layout: nada de `window.matchMedia`, `useMediaQuery` ou renderização condicional por largura.
- Tokens, cores e tipografia vêm do DESIGN.md. Cor nova só com contraste AA medido nos dois temas.
- Alvos de toque ≥ 44px em todas as larguras; foco visível; zero violações de axe (WCAG 2.1 AA) em todas as telas × temas × breakpoints.
- Sem rolagem horizontal em nenhuma tela ou largura (`document.documentElement.scrollWidth <= innerWidth`).
- Comandos multiplataforma (Prompt de Comando do Windows): `npx rimraf`, nada de `rm -rf`.
- Textos de UI em português, sentence case, sem caixa alta (The No-Caps Rule).
- Antes de escrever código Next, ler o guia relevante em `node_modules/next/dist/docs/` (AGENTS.md).

## Review Focus

1. **Valor grande no número herói em `lg`/`xl`** (por exemplo, cota de R$ 12.345,67 ou "−R$ 3.210,00" a 7,5rem): deve caber na coluna-âncora sem rolagem horizontal. Teste na Task 3.
2. **Celular deitado (844×390):** a barra inferior aparece, o último elemento do `main` fica acima dela e não há rolagem horizontal. Teste na Task 2.
3. **Descrição longa (80 caracteres sem espaço) na coluna da direita em 1024 (312px):** quebra a linha, sem rolagem horizontal. Teste na Task 4, que vale para Lançamentos e para o Início.
4. **Toast de desfazer em `lg`:** não fica embaixo do trilho e fica dentro da área de conteúdo. Teste na Task 4.
5. **Telas de coluna única no desktop** (primeiro saldo, erro de armazenamento): ficam centralizadas na área de conteúdo, com no máximo 560px, sem esticar para a grade. Teste na Task 4.

---

## Estrutura de arquivos

| Arquivo | Responsabilidade |
|---|---|
| `playwright.config.ts` (novo) | projetos por breakpoint, `webServer` com build de produção na porta 3200 |
| `e2e/apoio.ts` (novo) | `LARGURAS`, `semear(page, estado)`, `abrir(page, rota, {largura, tema})` |
| `e2e/navegacao.spec.ts` (novo) | posição e comportamento da navegação por breakpoint, link de pular, rolagem horizontal |
| `e2e/layout.spec.ts` (novo) | Review Focus 1, 3, 4, 5 |
| `e2e/axe.spec.ts` (novo) | axe em telas × temas × breakpoints |
| `e2e/prints.spec.ts` (novo) | prints (rodam só com `PRINTS_DIR` definido) |
| `src/app/globals.css` | `--breakpoint-xl: 90rem` |
| `src/components/estilos.ts` | `colunaTela`, `gradeTela`, `colunaAncora` |
| `src/components/NavBar.tsx` | barra / trilho / lateral |
| `src/components/PularParaConteudo.tsx` (novo) | link de pular |
| `src/app/layout.tsx` | ordem do DOM e wrapper `#conteudo` |
| `src/components/Desfazer.tsx`, `AvisoDemo.tsx`, `PortaoDados.tsx` | alinhamento ao conteúdo |
| `src/app/page.tsx`, `lancamentos/page.tsx`, `ajustes/page.tsx` | grades por tela |
| `src/components/UltimosLancamentos.tsx` (novo) | lista dos 5 mais recentes no Início |
| `DESIGN.md`, `PRODUCT.md`, `README.md` | Layout, Navigation, Capabilities, status |

---

### Task 1: Playwright, axe por breakpoint e prints "antes"

**Files:**
- Create: `playwright.config.ts`, `e2e/apoio.ts`, `e2e/axe.spec.ts`, `e2e/prints.spec.ts`
- Modify: `package.json`, `.gitignore`, `vitest.config.ts` (sem mudança de `include`, só conferir que `e2e/` fica de fora)
- Create: `docs/prints/fase-2/antes/*.png`

**Interfaces:**
- Produces:
  - `LARGURAS = { celular: {width:390,height:844}, tablet: {width:768,height:1024}, notebook: {width:1024,height:768}, desktop: {width:1440,height:900} }`;
  - `semear(page, estado: {ajuste, contas, lancamentos, demo?})`, que grava `localStorage['grana:v1'] = JSON.stringify({ state, version: 1 })` via `addInitScript`;
  - `abrir(page, rota, { largura: keyof typeof LARGURAS, tema: 'light'|'dark' })`, que faz `setViewportSize` + `emulateMedia({ colorScheme })` + `goto` e espera `main:not([aria-busy])`;
  - `estadoDemo()`, que reutiliza `gerarDemo` de `src/lib/dados/demo.ts`.
- Scripts: `"test:e2e": "playwright test"` e `"prints": "playwright test e2e/prints.spec.ts"`.

- [ ] **Step 1:** `npm i -D @playwright/test @axe-core/playwright cross-env` e `npx playwright install chromium`. Adicione `test-results/`, `playwright-report/` e `blob-report/` ao `.gitignore`.
- [ ] **Step 2:** `playwright.config.ts` com `testDir: 'e2e'`, `use.baseURL: 'http://localhost:3200'`, `use.locale: 'pt-BR'`, `use.timezoneId: 'America/Sao_Paulo'`, `webServer: { command: 'npm run build && npm run start -- -p 3200', url: 'http://localhost:3200', reuseExistingServer: !process.env.CI, timeout: 180_000 }` e um único projeto `chromium`. A largura é escolhida em cada teste por `abrir`.
- [ ] **Step 3:** `e2e/axe.spec.ts`: para cada largura × tema × cenário, um teste `axe: <cenário> em <largura> (<tema>)` que roda `new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()` e verifica `expect(violations).toEqual([])`. Os cenários são: primeiro saldo (sem dados), Início com demo, Lançamentos com demo e Ajustes com demo.
- [ ] **Step 4:** Rode `npm run test:e2e -- e2e/axe.spec.ts`. Esperado: PASS em todos os 32 testes; o código atual já passou no axe em 390. Se algo falhar em 1024/1440, registre e corrija na task que mexer naquela tela, sem mascarar.
- [ ] **Step 5:** `e2e/prints.spec.ts`: o teste é pulado se `process.env.PRINTS_DIR` não estiver definido. Para cada tela (`inicio`, `lancamentos`, `ajustes`) com demo × largura (`celular`, `notebook`, `desktop`) × tema, gera `page.screenshot({ fullPage: true, path: \`${PRINTS_DIR}/${tela}-${largura.width}-${tema === 'dark' ? 'escuro' : 'claro'}.png\` })`. Antes do print, faz `page.clock.setFixedTime(new Date('2026-12-15T12:00:00-03:00'))` para que o demo e os prints não dependam do dia.
- [ ] **Step 6:** Ainda sem mudança de layout, rode `npx cross-env PRINTS_DIR=docs/prints/fase-2/antes npm run prints` (funciona no cmd e em qualquer SO). Esperado: 18 PNGs.
- [ ] **Step 7:** Rode `npm test` (Vitest). Esperado: 134 passando, sem pegar arquivos de `e2e/`.
- [ ] **Step 8: Commit** `test(e2e): Playwright com axe por breakpoint e prints "antes" da Fase 2`

### Task 2: navegação adaptativa (barra → trilho → lateral) e link de pular

**Files:**
- Create: `e2e/navegacao.spec.ts`, `src/components/PularParaConteudo.tsx`, `tests/components/NavBar.test.tsx`
- Modify: `src/app/globals.css`, `src/components/NavBar.tsx`, `src/app/layout.tsx`, `src/components/estilos.ts`, as três páginas (só o padding inferior do `main` e `id`), `DESIGN.md` (Navigation, Layout › Breakpoints)

**Interfaces:**
- Produces:
  - wrapper `<div id="conteudo" tabIndex={-1} className="lg:pl-[88px] xl:pl-[248px]">` no layout, que é o alvo do link de pular;
  - `PularParaConteudo()`, que renderiza `<a href="#conteudo">Pular para o conteúdo</a>`, visível só com foco;
  - `estilos.paddingInferiorMain = 'pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-16'`.

- [ ] **Step 1: testes e2e (devem falhar).** Em `e2e/navegacao.spec.ts`, para cada largura, abrindo o Início com demo:
  ```ts
  test('celular e tablet: barra inferior', ...)   // 390 e 768
  //   nav = page.getByRole('navigation', { name: 'Principal' })
  //   box.x === 0, box.width === viewport.width, Math.abs(box.y + box.height - viewport.height) <= 1, 64 <= box.height <= 80
  test('1024: trilho lateral de 88px', ...)
  //   box.x === 0, box.y === 0, box.width === 88, box.height === viewport.height
  //   page.getByRole('main') box.x >= 88
  //   getByRole('link', { name: 'Lançamentos' }) visível (rótulo em texto, não só ícone)
  test('1440: lateral de 248px com a marca', ...)
  //   box.width === 248; nav.getByText('grana') visível; main box.x >= 248
  test('em toda largura: uma navegação só e destino ativo', ...)
  //   page.getByRole('navigation').count() === 1
  //   clicar "Lançamentos" → URL /lancamentos e o link tem aria-current="page"; "Início" não tem
  test('em toda largura: sem rolagem horizontal', ...)   // Início, Lançamentos, Ajustes
  test('celular deitado 844×390: barra inferior e último item do main acima dela', ...)   // Review Focus 2
  //   rolar até o fim; o último elemento focável do main tem bottom <= nav top
  test('link de pular: primeiro Tab foca, Enter leva ao conteúdo', ...)
  //   Tab → focused tem nome "Pular para o conteúdo" e está visível; Enter → document.activeElement.id === 'conteudo'
  ```
- [ ] **Step 2:** Rode `npm run test:e2e -- e2e/navegacao.spec.ts`. Esperado: FAIL em 1024/1440 (a barra continua embaixo) e no link de pular (não existe).
- [ ] **Step 3: teste unitário (deve falhar).** Em `tests/components/NavBar.test.tsx`: `renderiza a marca "grana" só para a lateral` (o texto existe no DOM, num elemento com classe `hidden xl:block`), e `os 3 destinos na ordem Início, Lançamentos, Ajustes`, com `aria-current` no da rota atual (mock de `usePathname`). Rode `npx vitest run tests/components/NavBar.test.tsx`; esperado: FAIL na marca.
- [ ] **Step 4:** Implemente:
  - `--breakpoint-xl: 90rem` no `@theme`.
  - `NavBar` com as classes base de hoje e, em `lg:`, `top-0 bottom-auto right-auto h-dvh w-[88px] border-t-0 border-r flex-col`; os itens ficam empilhados a partir de `pt-6`, com 72px de altura cada. Em `xl:`, `w-[248px] px-4`: a marca aparece (`hidden xl:block font-display text-[1.25rem] font-bold text-berinjela dark:text-texto px-3 pb-6`) e os itens viram linhas de 48px (`xl:flex-row xl:justify-start xl:gap-3 xl:px-3 xl:rounded-full`), com a pílula ativa cobrindo a linha. Em `xl`, o `<span>` da pílula do ícone perde o fundo, para não ter pílula dupla.
  - O layout passa a ter a ordem `PularParaConteudo` → `NavBar` → `#conteudo` (AvisoDemo + children).
  - Os `main` das páginas trocam o padding inferior fixo por `paddingInferiorMain`.
- [ ] **Step 5:** Rode `npx vitest run tests/components/NavBar.test.tsx` e `npm run test:e2e -- e2e/navegacao.spec.ts e2e/axe.spec.ts`. Esperado: PASS.
- [ ] **Step 6:** No DESIGN.md, reescreva **Navigation** (barra < 1024, trilho 1024–1439, lateral ≥ 1440, link de pular, ordem do DOM) e acrescente a tabela de breakpoints em **Layout**. No frontmatter, `nav-rail` (largura 88px) e `nav-sidebar` (largura 248px, fundo `surface`).
- [ ] **Step 7:** Rode `npm test`. Esperado: tudo passando (a base é 134 + os novos).
- [ ] **Step 8: Commit** `feat(nav): barra inferior no celular, trilho em 1024 e lateral em 1440`

### Task 3: Início em duas colunas (opção escolhida)

**Files:**
- Create: `src/components/UltimosLancamentos.tsx`, `e2e/layout.spec.ts` (bloco "Início")
- Modify: `src/app/page.tsx`, `src/components/estilos.ts`, `src/components/NumeroDoDia.tsx` (tamanho em `lg`/`xl`), `tests/app/inicio.test.tsx`, `DESIGN.md` (Layout, Número do dia)
- Só na opção B: `src/components/ReguaFolego.tsx` (variante `larga`) e `tests/components/ReguaFolego.test.tsx`

**Interfaces:**
- Consumes: `paddingInferiorMain` (Task 2).
- Produces:
  - `estilos.colunaTela = 'mx-auto flex w-full max-w-[480px] flex-col px-6 pt-8 md:max-w-[560px] md:px-8'`;
  - `estilos.gradeTela = 'mx-auto w-full max-w-[480px] px-6 pt-8 md:max-w-[560px] md:px-8 lg:grid lg:max-w-[56rem] lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] lg:gap-12 lg:px-12 lg:pt-10 xl:max-w-[68rem] xl:grid-cols-[minmax(0,35rem)_minmax(0,1fr)] xl:gap-20'`;
  - `UltimosLancamentos({ lancamentos, limite = 5 })`: `<section aria-labelledby="ultimos-lancamentos">` com h2 "Últimos lançamentos", lista em `cartao` (descrição, data curta, valor com sinal e `valor` tabular) e o link "Ver todos os lançamentos" para `/lancamentos`. Sem lançamentos, mostra "Nenhum lançamento ainda. Quando você registrar um gasto ou uma entrada, ele aparece aqui." e o link fantasma "Registrar o primeiro gasto" (`/lancamentos`).
  - Estados vazios de "Ainda vence este mês", em todas as larguras: **sem contas cadastradas**, "Você ainda não tem contas fixas. Aluguel, internet e assinaturas entram aqui e saem do cálculo antes da divisão por dia." com o link fantasma "Adicionar conta fixa" (`/ajustes#secao-contas`); **todas pagas**, "Tudo pago este mês. Nenhuma conta fixa vence até o fim do mês." sem ação.
  - Coluna da direita visualmente secundária: títulos em `tituloSecao` (nada de Bricolage de display), listas em `cartao`, ações só fantasmas (a única ação primária do Início continua sendo "Registrar gasto", na coluna-âncora), texto vazio em `texto-suave`.

- [ ] **Step 1: testes unitários (devem falhar).** Em `tests/app/inicio.test.tsx`:
  - `mostra os 5 lançamentos mais recentes, do mais novo ao mais antigo`, com 7 lançamentos semeados: 5 `listitem` dentro de `region` "Últimos lançamentos", e o primeiro é o de data mais recente;
  - `Últimos lançamentos fica escondido abaixo de lg`, verificando que a `section` tem as classes `hidden lg:flex`;
  - `sem contas cadastradas: explica e oferece "Adicionar conta fixa"` e `com todas as contas pagas: diz "Tudo pago este mês."`;
  - `sem lançamentos: "Nenhum lançamento ainda." com link para registrar`;
  - `a ordem de leitura continua: título, número, régua, selo, ação, contas`, pela sequência dos elementos no DOM (h1 → texto do número → `meter` → selo → link "Registrar gasto" → h2 "Ainda vence este mês").
- [ ] **Step 2:** Rode `npx vitest run tests/app/inicio.test.tsx`. Esperado: FAIL nos dois primeiros.
- [ ] **Step 3: testes e2e (devem falhar).** Em `e2e/layout.spec.ts`:
  - `Início em 1024: número e régua à esquerda, listas à direita`: o `meter` tem `box.x + box.width <= ` o `x` do h2 "Ainda vence este mês"; a largura do `meter` fica entre 470 e 480 (opção A) ou é ≥ 800 (opção B).
  - `Início em 390 e 768: "Últimos lançamentos" não aparece` (`toBeHidden`).
  - `número herói grande cabe na coluna` (Review Focus 1): semeie um saldo de R$ 400.000,00 sem contas (cota de 5 dígitos) e, em outro cenário, contas maiores que o saldo em R$ 3.210,00; em 1024 e 1440, o `scrollWidth` do documento fica ≤ `innerWidth` e o box do número fica dentro da coluna.
- [ ] **Step 4:** Implemente a opção escolhida:
  - **A:** o `main` usa `gradeTela`. A coluna 1 (`flex flex-col gap-8`) tem h1, número, régua + selo + frase, aviso apertado e "Registrar gasto". A coluna 2 (`flex flex-col gap-8`, `mt-8 lg:mt-0`) tem "Ainda vence este mês" e `UltimosLancamentos` (`hidden lg:flex`). A coluna esquerda não fica *sticky*.
  - **B:** h1 em largura total. O cabeçalho é `lg:grid-cols-2`: número à esquerda; selo, frase e ação à direita, alinhados ao fim. Abaixo vem `ReguaFolego variante="larga"` (só `lg+`; abaixo de `lg` continua a régua atual), com marcas de dia e marcadores de vencimento `aria-hidden`. As duas listas ficam lado a lado embaixo. Nessa opção, o teste de `ReguaFolego` cobre: uma marca por dia restante; um marcador por conta pendente na posição `(dia − hoje) / diasRestantes`; o mesmo `aria-valuetext` da régua atual.
  - `NumeroDoDia`: `lg:text-[6.5rem] xl:text-[7.5rem]` no valor, com o "R$" e os centavos nas mesmas proporções (0,4em/0,5em).
- [ ] **Step 5:** Rode `npx vitest run tests/app/inicio.test.tsx` e `npm run test:e2e -- e2e/layout.spec.ts e2e/navegacao.spec.ts e2e/axe.spec.ts`. Esperado: PASS.
- [ ] **Step 6:** No DESIGN.md, substitua em **Layout** o parágrafo "No desktop, o app continua sendo uma coluna de celular centrada…" pela regra da opção escolhida, com a ordem de leitura e as colunas, e, em **Número do dia**, registre os tamanhos de `lg`/`xl`.
- [ ] **Step 7:** Rode `npm test`. Esperado: tudo passando.
- [ ] **Step 8: Commit** `feat(inicio): duas colunas a partir de 1024 com o número do dia no centro`

### Task 4: Lançamentos, Ajustes e telas de coluna única no desktop

**Files:**
- Modify: `src/app/lancamentos/page.tsx`, `src/app/ajustes/page.tsx`, `src/app/page.tsx` (`PrimeiroSaldo` usa `colunaTela`), `src/components/PortaoDados.tsx`, `src/components/Desfazer.tsx`, `src/components/AvisoDemo.tsx`, `e2e/layout.spec.ts`

**Interfaces:**
- Consumes: `gradeTela`, `colunaTela` (Task 3); wrapper `#conteudo` e larguras da navegação (Task 2).

- [ ] **Step 1: testes e2e (devem falhar).** Em `e2e/layout.spec.ts`:
  - `Lançamentos em 1024 e 1440: formulário à esquerda, histórico à direita`: o box do `form` fica à esquerda do h2 "Histórico", sem sobreposição.
  - `Ajustes em 1024 e 1440: saldo e contas fixas à esquerda, CSV à direita`: o h2 de saldo e o de contas ficam na coluna 1, e o h2 do CSV tem `x` maior que o da coluna 1.
  - `descrição longa quebra a linha na coluna estreita` (Review Focus 3): semeie um lançamento com 80 caracteres sem espaço; em 1024, em Lançamentos e no Início, sem rolagem horizontal.
  - `toast de desfazer fica na área de conteúdo` (Review Focus 4): em 1024, remova um lançamento; o toast (`getByRole('status')` com o texto "removido") tem `box.x >= 88` e `box.y + box.height <= viewport.height - 24`; em 390, continua acima da barra (`bottom <= nav.top`).
  - `primeiro saldo e erro de armazenamento ficam em coluna única centralizada` (Review Focus 5): em 1440, sem dados, o `main` tem largura ≤ 560 e o centro está a no máximo 2px do centro da área de conteúdo (`248 + (1440 − 248) / 2`).
  - `aviso de demo alinhado ao conteúdo`: em 1440, o `x` do texto do aviso fica a no máximo 2px do `x` do h1.
- [ ] **Step 2:** Rode `npm run test:e2e -- e2e/layout.spec.ts`. Esperado: FAIL nesses testes (os da Task 3 seguem passando).
- [ ] **Step 3:** Implemente:
  - **Lançamentos:** `gradeTela`, com h1 + formulário na coluna 1 e o histórico na coluna 2. A descrição da lista usa `min-w-0 break-words` (`[overflow-wrap:anywhere]`).
  - **Ajustes:** `gradeTela`, com h1 + saldo + contas fixas na coluna 1 e CSV + demais seções na coluna 2.
  - **PrimeiroSaldo e PortaoDados:** usam `colunaTela`.
  - **Desfazer:** o contêiner ganha `lg:bottom-8 lg:left-[88px] xl:left-[248px]`.
  - **AvisoDemo:** o contêiner interno usa as mesmas larguras máximas e margens de `gradeTela`.
- [ ] **Step 4:** Rode `npm run test:e2e` (toda a suíte e2e). Esperado: PASS.
- [ ] **Step 5:** Rode `npm test`. Esperado: tudo passando.
- [ ] **Step 6: Commit** `feat(layout): Lançamentos e Ajustes em duas colunas; toast e aviso alinhados ao conteúdo`

### Task 5: revisão visual, prints "depois", docs e PR

**Files:**
- Create: `docs/prints/fase-2/depois/*.png`
- Modify: `PRODUCT.md` (Capabilities), `README.md` (status, `npm run test:e2e`, `npm run prints`), `docs/superpowers/plans/2026-12-08-fase-1-mvp.md` (Fase 2 marcada como concluída)

- [ ] **Step 1:** Revisão com o ui-ux-pro-max (contraste, toque ≥ 44px, foco, hierarquia) e com o frontend-design (consistência com o DESIGN.md: uma só Bricolage de display por tela, nenhum cartão de métrica, cores só da paleta) em 390, 768, 1024 e 1440, nos dois temas. Corrija o que aparecer, com um teste que falhe antes sempre que o problema puder ser testado.
- [ ] **Step 2:** `npx cross-env PRINTS_DIR=docs/prints/fase-2/depois npm run prints`. Esperado: 18 PNGs. Os de 390 devem ser iguais aos de "antes"; compare os pares e explique qualquer diferença.
- [ ] **Step 3:** Atualize o PRODUCT.md, o README e o roadmap.
- [ ] **Step 4:** Rode `npm run lint`, `npm test` e `npm run test:e2e`. Esperado: tudo passando.
- [ ] **Step 5: Commit** `docs: prints antes/depois da Fase 2, PRODUCT e README`
- [ ] **Step 6:** `git push -u origin fase-2` e `gh pr create --base main --head fase-2`. A descrição, em português, traz: o que mudou, uma tabela de prints antes/depois (390, 1024 e 1440 × claro/escuro × 3 telas) usando URLs `raw.githubusercontent.com/.../fase-2/docs/prints/...`, como testar (`npm test`, `npx playwright install chromium`, `npm run test:e2e`) e as decisões principais (trilho em 1024, opção do Início, só CSS). Termina com a linha de atribuição do Claude Code.

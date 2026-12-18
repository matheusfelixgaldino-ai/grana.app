# Fase 3: Categorias personalizáveis — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** dar categoria (nome, ícone, cor) aos gastos, com gerenciamento, seletor de baixo atrito no registro, "Onde mais gastei" no Início, CSV v2 e demo categorizado.

**Architecture:**
- **Modelo:** `Categoria` passa a ser um item persistido no store (Zustand, versão 2, com migração da v1). Um gasto aponta para uma categoria por `categoriaId?`.
- **Regra de leitura:** um gasto sem categoria, ou com uma categoria excluída, conta como "Outros". Por isso excluir uma categoria não reescreve nenhum gasto, e o Desfazer é trivial.
- **Cores:** os tons de categoria são tokens CSS próprios (`--cat-<tom>-ink/tint`), definidos em `globals.css` nos dois temas.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind 4, Zustand persist, lucide-react, Vitest com jsdom e vitest-axe, Playwright com axe.

**Spec:** `docs/superpowers/specs/2026-12-15-fase-3-categorias-design.md`

---

## Decisões da parada A (dono, 2026-12-15)

- **A1** (fileira no formulário) e **B1** (lista das 3 maiores). Os passos de A2 e B2 abaixo ficam só como registro.
- PRODUCT.md e roadmap: confirmado. O app começa pelo tempo, e "Onde mais foi meu dinheiro este mês?" é a segunda pergunta, depois do número, da régua e do "Registrar gasto". Os docs são atualizados na Task 7.
- Aprovados: as 8 categorias (sem Assinaturas), os 5 tons, a exclusão com Desfazer, o CSV v2 e a migração para "Outros".
- Ajustes pedidos:
  1. Ícones só em SVG do lucide-react, nunca emoji. Teste: nenhum caractere emoji (`\p{Extended_Pictographic}`) no catálogo nem nos nomes acessíveis.
  2. A sugestão pela descrição deixa a pílula marcada, como uma escolha comum, e um toque troca. O leitor de tela anuncia "Categoria sugerida: Transporte" numa região `aria-live="polite"`, e a pílula sugerida diz "Transporte, sugerida". (Task 3)
  3. CSV: no máximo 20 categorias novas por importação (`LIMITE_CATEGORIAS_NOVAS = 20`). As linhas com nomes além do limite entram em "Outros", e o resultado avisa: "N categorias novas além do limite de 20 entraram em Outros". (Task 6)

## Decisões de execução

- **Task 3:** a fileira "Categoria" fica **depois** da Descrição, não depois do Valor como no desenho. A sugestão nasce da descrição, então a categoria marcada aparece logo abaixo de onde a pessoa está digitando, e não acima, fora da vista. Se estiver errado, custa mover um bloco no formulário.
- **Task 3:** no histórico, entradas ganham um círculo menta com "+" no lugar do ícone de categoria, para alinhar as linhas. A segunda linha diz "Entrada · 04/12".
- **Task 4:** "Ver todas as categorias" abre o resto da lista no lugar (botão com `aria-expanded`), em vez de levar a Lançamentos, porque o histórico não mostra totais por categoria e o nome do link prometeria algo que a tela de destino não tem. Cada linha leva a `/lancamentos?categoria=<id>`. Ordem de leitura de cada linha: nome, valor e parte.
- **Task 4:** a categorização do demo (parte da Task 6) veio antes, para os prints da parada B mostrarem dados reais. O CSV v2 continua na Task 6.
- **Task 6:** no CSV, o nome "Outros" (ou o nome que a pessoa deu a ela) entra sem `categoriaId`, que é a mesma leitura. Um nome com mais de 24 caracteres é cortado no limite. Linhas repetidas não criam categoria. `exportarCSV` e `importarCSV` usam as categorias iniciais quando ninguém passa as do aparelho.
- **Task 6:** a revisão da importação diz "Cria N categorias novas: …" antes de gravar, para nada ser criado sem a pessoa ver.
- **Task 1:** `restaurarCategoria(c, posicao)` recebe a posição original, para o Desfazer devolver a categoria ao mesmo lugar da lista. `sugerirCategoria` recebe as categorias e não sugere uma que foi excluída.
- **Revisão final:** pagamento de conta fixa não tem categoria em lugar nenhum: aparece como "Conta fixa" no histórico, fica fora do filtro e da sugestão e sai com a categoria vazia no CSV (`ehGastoVariavel`).
- **Revisão final:** o filtro por categoria mostra todos os meses e diz isso no texto, em vez de filtrar também o mês, porque a lista é o histórico da categoria. Se estiver errado, custa um parâmetro a mais na URL.
- **Revisão final:** se o nome de uma categoria excluída foi reusado, o Desfazer a devolve com um nome livre ("Lazer 2"), em vez de fundir as duas, para não misturar gastos sem a pessoa pedir.

## Opções apresentadas na parada A

### Escolher a categoria ao registrar um gasto

**A1: fileira de categorias no formulário.** As categorias aparecem como pílulas (ícone + nome) logo abaixo do Valor, quebrando em linhas, todas visíveis. Um toque escolhe e outro toque desmarca. É um grupo de rádio (`role="radiogroup"`) com uma opção "Outros" sempre presente. Se a pessoa não escolher nada, o gasto vai para "Outros".

```
 celular (390)                         desktop (coluna-âncora)
┌──────────────────────────────┐      ┌───────────────────────────────┐
│ Lançamentos                  │      │ Lançamentos                   │
│ ┌──────────────────────────┐ │      │ ┌───────────────────────────┐ │
│ │ (Gasto)    ( Entrada )   │ │      │ │ (Gasto)     ( Entrada )   │ │
│ │ Valor                    │ │      │ │ Valor                     │ │
│ │ [ R$ 18,90             ] │ │      │ │ [ R$ 18,90              ] │ │
│ │ Categoria                │ │      │ │ Categoria                 │ │
│ │ (🍴 Comida) (🧺 Mercado)  │ │      │ │ (🍴 Comida) (🧺 Mercado)   │ │
│ │ (🚌 Transporte) (🎟 Lazer)│ │      │ │ (🚌 Transporte) (🎟 Lazer)  │ │
│ │ (💊 Saúde) (🎓 Estudos)   │ │      │ │ (💊 Saúde) (🎓 Estudos)     │ │
│ │ (🛍 Compras) (🏷 Outros)  │ │      │ │ (🛍 Compras) (🏷 Outros)    │ │
│ │ Descrição                │ │      │ │ Descrição  [ Lanche     ] │ │
│ │ [ Lanche               ] │ │      │ │ Data       [ 15/12      ] │ │
│ │ Data [ 15/12           ] │ │      │ │ [        Salvar         ] │ │
│ │ [        Salvar        ] │ │      │ └───────────────────────────┘ │
│ └──────────────────────────┘ │      └───────────────────────────────┘
└──────────────────────────────┘
 (os emojis acima só desenham o lugar do ícone; no app são ícones Lucide)
```

- **Ganha:**
  - um toque, sem abrir nada;
  - a pessoa vê todas as opções e aprende onde cada uma fica;
  - funciona igual no teclado (setas no grupo de rádio).
- **Perde:** o formulário cresce cerca de 4 linhas de 44px no celular. Com 12 categorias ou mais, a fileira fica longa e empurra o "Salvar" para baixo da dobra.

**A2: campo que abre uma folha.** Uma linha "Categoria: 🏷 Outros ›" no formulário. O toque abre uma folha (um `dialog` que sobe de baixo no celular e aparece centrado no desktop) com a grade de categorias. Escolher fecha a folha.

```
 celular (390), formulário           celular (390), folha aberta
┌──────────────────────────────┐    ┌──────────────────────────────┐
│ ┌──────────────────────────┐ │    │░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│ │ (Gasto)    ( Entrada )   │ │    │░░░░░░░ (formulário atrás) ░░░│
│ │ Valor                    │ │    │┌────────────────────────────┐│
│ │ [ R$ 18,90             ] │ │    ││ Categoria do gasto      ✕  ││
│ │ Categoria                │ │    ││ ┌──────┐┌──────┐┌──────┐   ││
│ │ [ 🏷 Outros          › ] │ │    ││ │  🍴  ││  🧺  ││  🚌  │   ││
│ │ Descrição                │ │    ││ │Comida││Mercad││Transp│   ││
│ │ [ Lanche               ] │ │    ││ └──────┘└──────┘└──────┘   ││
│ │ Data [ 15/12           ] │ │    ││ ┌──────┐┌──────┐┌──────┐   ││
│ │ [        Salvar        ] │ │    ││ │  🎟  ││  💊  ││  🎓  │   ││
│ └──────────────────────────┘ │    ││ │Lazer ││Saúde ││Estudo│   ││
└──────────────────────────────┘    ││ └──────┘└──────┘└──────┘   ││
                                    ││ ┌──────┐┌──────┐           ││
                                    ││ │  🛍  ││  🏷  │           ││
                                    ││ │Compra││Outros│           ││
                                    ││ └──────┘└──────┘           ││
                                    │└────────────────────────────┘│
                                    └──────────────────────────────┘
```

- **Ganha:**
  - o formulário fica do tamanho de hoje;
  - a grade comporta muitas categorias, com rolagem dentro da folha.
- **Perde:**
  - mais um toque e uma troca de contexto em todo gasto categorizado;
  - o diálogo exige prender o foco, fechar com Esc e devolver o foco, ou seja, mais código e mais lugares para errar;
  - a escolha atual fica escondida atrás de uma linha.

**Recomendação: A1.**
- O uso mais comum é registrar na hora da compra, com uma mão. Um toque visível ganha de dois toques.
- A sugestão pela descrição (spec) faz o caso repetido ("Ônibus") não exigir toque nenhum.
- O conjunto inicial tem 8 categorias, que cabem em 4 linhas.
- Se um dia passar de 12, a fileira mostra as 7 mais usadas mais "Mais categorias", e isso vira uma issue.

### "Onde mais gastei" no Início

Nas duas opções, a seção vem depois de "Registrar gasto" no celular e é a primeira da coluna da direita no desktop. O conteúdo é o do spec: mês corrente, gastos variáveis, sem contas fixas, sem barras e sem número em display.

**B1: lista curta das 3 maiores.** Título "Onde mais foi este mês", uma lista em cartão com as 3 maiores categorias (ícone com o tom, nome, valor e a parte do total em texto pequeno) e o link fantasma "Ver todas as categorias", que leva a Lançamentos filtrado por categoria.

```
 celular (390), abaixo da dobra           desktop (1440), coluna da direita
┌──────────────────────────────┐        ┌────────────────┬──────────────────────────┐
│ Seu fôlego                   │        │ Seu fôlego     │ Onde mais foi este mês   │
│ Ainda dá para gastar hoje    │        │                │ ┌──────────────────────┐ │
│ R$ 14,19                     │        │ R$ 14,19       │ │ 🍴 Comida    R$ 182,40│ │
│ dos R$ 26,09 por dia         │        │ dos R$ 26,09…  │ │    31% dos gastos    │ │
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━░░ │        │ ━━━━━━━━━━━━░░ │ │ 🧺 Mercado   R$ 156,47│ │
│ [ No limite ] frase…         │        │ [No limite]…   │ │    27% dos gastos    │ │
│ [     Registrar gasto      ] │        │ [Registrar …]  │ │ 🚌 Transporte R$ 98,30│ │
│ ──────────── dobra ───────── │        │                │ │    17% dos gastos    │ │
│ Onde mais foi este mês       │        │                │ └──────────────────────┘ │
│ ┌──────────────────────────┐ │        │                │ Ver todas as categorias  │
│ │ 🍴 Comida       R$ 182,40 │ │        │                │                          │
│ │    31% dos gastos         │ │        │                │ Ainda vence este mês     │
│ │ 🧺 Mercado      R$ 156,47 │ │        │                │ ┌──────────────────────┐ │
│ │    27% dos gastos         │ │        │                │ │ Streaming   R$ 21,90 │ │
│ │ 🚌 Transporte    R$ 98,30 │ │        │                │ └──────────────────────┘ │
│ │    17% dos gastos         │ │        │                │ Últimos lançamentos …    │
│ └──────────────────────────┘ │        └────────────────┴──────────────────────────┘
│ Ver todas as categorias      │
│ Ainda vence este mês …       │
└──────────────────────────────┘
```

- **Ganha:**
  - responde a pergunta e mostra a comparação, sem gráfico;
  - tem o mesmo desenho das outras listas da coluna da direita, coerente com os cartões que você aprovou na Fase 2.
- **Perde:** mais uma seção inteira no Início; no celular, empurra "Ainda vence este mês" para mais longe.

**B2: uma frase.** Sem cartão: uma linha com o ícone da categoria campeã e uma frase.

```
 celular (390)                            desktop (1440), coluna da direita
┌──────────────────────────────┐        ┌────────────────┬──────────────────────────┐
│ …                            │        │ …              │ Onde mais foi este mês   │
│ [     Registrar gasto      ] │        │ [Registrar …]  │ 🍴 Comida: R$ 182,40,    │
│ ──────────── dobra ───────── │        │                │ quase um terço do que    │
│ Onde mais foi este mês       │        │                │ você gastou. Depois vêm  │
│ 🍴 Comida: R$ 182,40, quase  │        │                │ Mercado e Transporte.    │
│ um terço do que você gastou. │        │                │ Ver por categoria        │
│ Depois vêm Mercado e         │        │                │                          │
│ Transporte.                  │        │                │ Ainda vence este mês …   │
│ Ver por categoria            │        │                │                          │
│ Ainda vence este mês …       │        └────────────────┴──────────────────────────┘
└──────────────────────────────┘
```

- **Ganha:**
  - o mais calmo possível, no tom do app ("alerta sem pânico");
  - ocupa pouco e não parece relatório.
- **Perde:**
  - só uma categoria tem valor; a comparação fica implícita;
  - frases com proporção ("quase um terço") exigem uma regra de arredondamento em texto, que é mais frágil de testar e de traduzir;
  - no desktop, a coluna da direita fica com um bloco de texto solto entre duas listas em cartão.

**Recomendação: B1.**
- Ela responde de fato "onde mais", e a pessoa quer comparar.
- Ela é coerente com as duas listas da coluna da direita.
- Ela continua secundária: Figtree, sem display, abaixo da dobra no celular.
- O percentual em texto pequeno (`ink-muted`) ajuda sem virar métrica.

**Decisão do PRODUCT.md (parada A):** confirmar que "Onde mais gastei" entra no Início, o que atualiza o PRODUCT.md (Capabilities) e o roadmap. Veja a seção "Conflito com o PRODUCT.md" do spec.

---

## Global Constraints

- Respostas, textos e commits em pt-BR. Comandos multiplataforma (`npx rimraf`, não `rm -rf`).
- `frontend-design` e `ui-ux-pro-max` em toda mudança de interface.
- Um único display em Bricolage por tela (o número do dia). Nada de cartão de métrica, barra empilhada, rosca ou barra horizontal no "Onde mais gastei".
- Categoria nunca só pela cor: sempre ícone + nome. A cor pinta só o ícone e o fundo dele.
- Tons de categoria: âmbar, oliva, azul, magenta e ardósia, com os hex do spec. Nenhum usa coral, menta, lavanda ou berinjela.
- AA nos dois temas (texto ≥ 4,5:1, ícone ≥ 3:1). Toque ≥ 44px. Sem rolagem horizontal em 390, 768, 1024 e 1440, nem com fonte em 200%.
- "Outros" tem o id fixo `'outros'` e não pode ser excluída.
- Nome de categoria: obrigatório, até 24 caracteres, único sem diferenciar maiúsculas e acentos.
- Categoria é só para gastos. Pagamentos de conta fixa (`contaFixaId`) ficam fora do "Onde mais gastei".
- A chave de armazenamento continua `grana:v1`, agora com `version: 2` e migração. A chave de duplicata do CSV não muda.
- Os prints de 390 de Ajustes e Lançamentos **vão** mudar (novas seções e campo). Explicar no PR.

## Review Focus

1. **Excluir uma categoria com gastos e desfazer:** os gastos voltam a aparecer na categoria, no histórico e no "Onde mais gastei", e nenhum gasto muda no armazenamento. Teste na Task 1 (store) e na Task 5 (tela).
2. **CSV com nome de categoria em outra caixa ou sem acento** ("saude", "COMIDA"): casa com a categoria existente e não cria duplicata. Teste na Task 6.
3. **Nome de categoria com 24 caracteres** no seletor, no histórico, no "Onde mais gastei" e na coluna da direita em 1024: quebra a linha, sem rolagem horizontal. Teste e2e na Task 4.
4. **Dados da Fase 2 (store v1) abrindo a Fase 3:** a migração cria as 8 categorias, mantém todos os lançamentos e não abre a tela de erro de armazenamento. Teste na Task 1.
5. **Virada do mês:** dia 1 sem gastos no mês, mas com histórico do mês anterior, mostra o estado vazio do "Onde mais gastei", e não os dados do mês passado. Teste na Task 4.

---

### Task 1: Modelo, catálogo e store v2

**Files:**
- Create: `src/lib/categorias/catalogo.ts`, `src/lib/categorias/regras.ts`
- Modify: `src/lib/folego/tipos.ts`, `src/lib/dados/store.ts`, `src/lib/dados/demo.ts` (só o tipo `DadosDemo` ganha `categorias`)
- Test: `tests/lib/categorias/regras.test.ts`, `tests/lib/dados/store.test.ts`

**Interfaces:**
- Produces:
  - `type ChaveCor = 'ambar' | 'oliva' | 'azul' | 'magenta' | 'ardosia'`
  - `type ChaveIcone`: união das chaves de `ICONES`
  - `interface Categoria { id: string; nome: string; icone: ChaveIcone; cor: ChaveCor }`
  - `Lancamento.categoriaId?: string`
  - `ID_OUTROS = 'outros'`
  - `CATEGORIAS_INICIAIS: Categoria[]`, com os 8 do spec e ids estáveis `'comida' | 'mercado' | 'transporte' | 'lazer' | 'saude' | 'estudos' | 'compras' | 'outros'`
  - `ICONES: Record<string, { Icone: LucideIcon; nome: string }>`, com cerca de 20 ícones e nome acessível em pt-BR
  - `TONS: Record<ChaveCor, { nome: string }>`: "Âmbar", "Oliva", "Azul", "Magenta", "Ardósia"
  - `categoriaDe(l: Lancamento, categorias: Categoria[]): Categoria`
  - `normalizarNome(nome: string): string`: trim, minúsculas, sem acento
  - `validarNome(nome: string, categorias: Categoria[], ignorarId?: string): string | null`, que devolve a mensagem de erro ou null
  - `sugerirCategoria(descricao: string, lancamentos: Lancamento[]): string | null`
  - store: `categorias: Categoria[]`, `adicionarCategoria(c: Omit<Categoria,'id'>): string`, `editarCategoria(id, dados: Omit<Categoria,'id'>)`, `removerCategoria(id)` (ignora `ID_OUTROS`), `restaurarCategoria(c)`
  - `NovoLancamentoStore` passa a aceitar `categoriaId?`

- [ ] **Step 1: Testes que falham** (`regras.test.ts`):
  - `categoriaDe`:
    - sem `categoriaId` → Outros;
    - com o id de uma categoria removida → Outros;
    - com id válido → a própria categoria.
  - `validarNome`:
    - `''` → `'Dê um nome à categoria'`;
    - 25 caracteres → `'Use até 24 caracteres'`;
    - `'comida'` com "Comida" existente → `'Já existe uma categoria com esse nome'`;
    - `'Comida'` ignorando o próprio id → `null`.
  - `sugerirCategoria('  ônibus ', ls)` devolve a categoria do **último** gasto (maior `criadoEm`) com a descrição normalizada igual; sem correspondência → null; entradas são ignoradas.
- [ ] **Step 2: Testes que falham** (`store.test.ts`):
  - estado inicial com `CATEGORIAS_INICIAIS`;
  - `removerCategoria('lazer')` não altera nenhum lançamento (compara o array de lançamentos inteiro);
  - `restaurarCategoria` devolve a categoria;
  - `removerCategoria('outros')` não faz nada;
  - **migração v1 → v2 (Review Focus 4):** gravar `localStorage['grana:v1']` com `{ state: { ajuste, contas, lancamentos: [3 itens], demo:false }, version: 1 }`, reidratar e esperar `categorias` igual a `CATEGORIAS_INICIAIS`, os 3 lançamentos intactos e `leituraFalhou() === false`.
- [ ] **Step 3:** rodar `npx vitest run tests/lib/categorias tests/lib/dados/store.test.ts`. Esperado: FAIL.
- [ ] **Step 4:** implementar.
  - O store usa `version: 2` e `migrate(persistido, versao)`, que acrescenta `categorias: CATEGORIAS_INICIAIS` quando `versao < 2`.
  - `partialize` inclui `categorias`.
  - `apagarTudo` volta às categorias iniciais.
  - `carregarDemo` usa as categorias do demo (Task 6; por enquanto, as iniciais).
- [ ] **Step 5:** rodar `npm test`. Esperado: tudo passando.
- [ ] **Step 6:** gerar os prints "antes" da fase: `npx cross-env PRINTS_DIR=docs/prints/fase-3/antes npm run prints` (18 PNGs). Isso pode ser feito antes do Step 4, a partir do main; o importante é que saiam do código anterior à Task 3.
- [ ] **Step 7:** commit `feat(categorias): modelo, catálogo inicial e store v2 com migração`.

### Task 2: Tokens de cor e ícone de categoria

**Files:**
- Create: `src/components/IconeCategoria.tsx`, `src/lib/categorias/tons.ts` (hex dos 5 tons × 4 valores, fonte única para CSS e teste)
- Modify: `src/app/globals.css` (`--cat-<tom>-ink`, `--cat-<tom>-tint` no claro e no escuro, e as cores `cat-*` no `@theme inline`), `DESIGN.md` (frontmatter `colors`, seção "Categorias")
- Test: `tests/lib/categorias/tons.test.ts`, `tests/components/IconeCategoria.test.tsx`

**Interfaces:**
- Consumes: `Categoria`, `ChaveCor`, `ICONES` (Task 1).
- Produces:
  - `<IconeCategoria categoria={c} tamanho?: 'sm' | 'md' />`: círculo `tint` com o ícone em `ink`, `aria-hidden`. O nome é sempre renderizado por quem usa o componente.
  - `TONS_HEX: Record<ChaveCor, { ink; tint; night; nightTint }>`
  - `classesTom(cor: ChaveCor): string`: classes Tailwind do fundo e do ícone

- [ ] **Step 1: Teste que falha** (`tons.test.ts`): para cada tom, o contraste de `ink` contra `#FFFFFF`, `#F7F3FA` e `tint` é ≥ 4,5, e o de `night` contra `#211429` e `nightTint` é ≥ 4,5. Ele também afirma que a matiz de cada `ink` fica a pelo menos 30° de 8° (coral), 161° (menta), 258° (lavanda) e 282° (berinjela). Escrever a função de contraste WCAG e a de matiz no próprio teste.
- [ ] **Step 2: Teste que falha** (`IconeCategoria.test.tsx`): renderiza o `svg` com `aria-hidden="true"`; `md` mede 40px e `sm` 32px (classes `size-10` e `size-8`); axe sem violações quando acompanhado do nome.
- [ ] **Step 3:** rodar os dois. Esperado: FAIL.
- [ ] **Step 4:** implementar. `globals.css` lê os mesmos hex do spec. Verificar com `git grep` que nenhum hex de categoria fica fora de `globals.css` e de `tons.ts`.
- [ ] **Step 5:** rodar `npm test`. Esperado: PASS. Commit `feat(categorias): tons acessíveis e ícone de categoria`.

### Task 3: Escolher a categoria ao registrar (opção escolhida na parada A) e histórico

**Files:**
- Create: `src/components/SeletorCategoria.tsx`
- Modify: `src/app/lancamentos/page.tsx`
- Test: `tests/app/lancamentos.test.tsx`, `e2e/layout.spec.ts`

**Interfaces:**
- Consumes: `useGrana().categorias`, `sugerirCategoria`, `IconeCategoria`, `ID_OUTROS`.
- Produces: `<SeletorCategoria categorias valor={id} onChange={(id) => …} />`, que controla o `categoriaId` do formulário.

- [ ] **Step 1: Testes que falham** (comuns a A1 e A2):
  - Escolher "Transporte" e salvar grava `categoriaId: 'transporte'`.
  - Salvar sem tocar grava `categoriaId: 'outros'`.
  - Com tipo "Entrada", o seletor some e o lançamento é salvo sem `categoriaId`.
  - Digitar "Ônibus" com um gasto anterior "Ônibus" em Transporte pré-seleciona Transporte.
  - Depois que a pessoa toca numa categoria, digitar a descrição não muda a escolha.
  - Depois de salvar, o seletor volta para "nenhuma escolha" (Outros).
  - Cada linha do histórico mostra o ícone e o nome da categoria (`getByText('Transporte')` dentro da linha).
  - axe sem violações.
- [ ] **Step 2: Testes da opção.**
  - **A1:**
    - `getByRole('radiogroup', { name: 'Categoria' })` com 8 `radio`, cada um com o nome visível;
    - as setas movem a seleção;
    - cada opção tem altura ≥ 44px (e2e).
  - **A2:**
    - o botão "Categoria: Outros" abre um `dialog` com o nome "Categoria do gasto";
    - o foco vai para a opção marcada;
    - Esc fecha e devolve o foco ao botão;
    - escolher fecha e o botão passa a dizer "Categoria: Transporte".
- [ ] **Step 3:** rodar `npx vitest run tests/app/lancamentos.test.tsx`. Esperado: FAIL.
- [ ] **Step 4:** implementar a opção escolhida.
  - O rótulo visível é "Categoria". As pílulas (A1) ou os cartões da folha (A2) usam `IconeCategoria` + nome, com seleção em `secundario-fundo` + borda `acao`, como o seletor Gasto/Entrada.
  - Histórico: `IconeCategoria sm` à esquerda da descrição; a linha de data passa a "Transporte · 15/12" (com o ponto como separador de dados, não como enfeite).
- [ ] **Step 5:** e2e em `layout.spec.ts`: seletor e histórico em 390 e 1024 sem rolagem horizontal, com uma categoria de 24 caracteres (Review Focus 3, parte 1).
- [ ] **Step 6:** rodar `npm test` e `npm run test:e2e`. Esperado: PASS. Commit `feat(lancamentos): categoria no registro e no histórico`.

### Task 4: "Onde mais gastei" no Início (opção escolhida na parada A) — **parada B depois desta task**

**Files:**
- Create: `src/lib/categorias/resumo.ts`, `src/components/OndeMaisGastei.tsx`
- Modify: `src/app/page.tsx`, `src/app/lancamentos/page.tsx` (filtro `?categoria=<id>` no histórico, alvo do link)
- Test: `tests/lib/categorias/resumo.test.ts`, `tests/app/inicio.test.tsx`, `e2e/layout.spec.ts`

**Interfaces:**
- Consumes: `categoriaDe`, `IconeCategoria`, `mesDe` (`src/lib/datas.ts`).
- Produces:
  - `ondeMaisGastei(lancamentos: Lancamento[], categorias: Categoria[], hoje: DataISO): { categoria: Categoria; total: number; parte: number }[]`, com `parte` em 0–1, ordenado por total desc e depois nome;
  - `<OndeMaisGastei itens limite?: number />`.

- [ ] **Step 1: Testes que falham** (`resumo.test.ts`):
  - só entram gastos do mês de `hoje` com `data <= hoje`; entradas e gastos com `contaFixaId` ficam fora;
  - gasto sem categoria soma em Outros;
  - a soma das `parte` é 1 (tolerância de 1e-9);
  - empate ordena por nome;
  - **virada do mês (Review Focus 5):** `hoje = '2026-12-01'`, sem gastos em dezembro e com gastos em novembro → `[]`.
- [ ] **Step 2: Testes que falham** (`inicio.test.tsx`):
  - o título "Onde mais foi este mês" aparece **depois** de "Registrar gasto" na ordem do documento;
  - não há outro elemento com a classe `numero-heroi`;
  - sem gastos no mês aparece o texto do spec;
  - o link leva a `/lancamentos?categoria=<id da primeira>` (B2) ou `/lancamentos` (B1, "Ver todas as categorias");
  - axe sem violações;
  - **B1:** 3 itens, cada um com o nome, o valor em BRL e o texto "31% dos gastos" (arredondamento `Math.round`);
  - **B2:** a frase da campeã e "Depois vêm Mercado e Transporte."; com só uma categoria, a segunda frase some. Regra das proporções: `parte ≥ 0,45` → "quase metade"; `≥ 0,3` → "quase um terço"; `≥ 0,2` → "cerca de um quinto"; abaixo de 0,2 → "a maior fatia do que você gastou".
- [ ] **Step 3:** rodar e ver falhar. Implementar a função e o componente. No desktop, `OndeMaisGastei` é a primeira seção da coluna da direita; no celular, vem depois de "Registrar gasto" (a mesma ordem no DOM resolve as duas). O filtro `?categoria=` em Lançamentos mostra "Mostrando: Comida" com o botão "Ver todos".
- [ ] **Step 4: e2e** (`layout.spec.ts`):
  - em 1024 e 1440, a seção fica na coluna da direita com o topo a no máximo 16px do h1;
  - em 390, o topo da seção fica abaixo do botão "Registrar gasto";
  - categoria de 24 caracteres sem rolagem horizontal (Review Focus 3, parte 2).
- [ ] **Step 5:** rodar `npm test` e `npm run test:e2e`. Commit `feat(inicio): onde mais foi o dinheiro este mês`.
- [ ] **Step 6: PARADA B.** Gerar prints do Início em 390, 1024 e 1440, claro e escuro, no scratchpad, e mandar ao dono. Esperar a aprovação.

### Task 5: Gerenciar categorias em Ajustes

**Files:**
- Create: `src/components/SecaoCategorias.tsx`, `src/components/FormCategoria.tsx`
- Modify: `src/app/ajustes/page.tsx` (seção na coluna 2, acima do CSV)
- Test: `tests/app/ajustes-categorias.test.tsx`

**Interfaces:**
- Consumes: as ações do store da Task 1, `validarNome`, `ICONES`, `TONS`, `IconeCategoria`, `useDesfazer`.

- [ ] **Step 1: Testes que falham:**
  - a lista mostra as 8 categorias, cada uma com o nome, "N gastos" (singular "1 gasto") e o botão "Editar <nome>";
  - **Nova categoria:**
    - preencher "Pet", escolher o ícone "Pata" (`radio` no grupo "Ícone") e o tom "Azul" (`radio` no grupo "Cor"), e salvar → aparece na lista e no seletor de Lançamentos;
    - nome repetido ou vazio mostra o erro inline do `validarNome`, associado ao campo (`aria-describedby`), e não salva;
  - **Editar:** renomear "Lazer" para "Rolê" → o histórico mostra "Rolê";
  - **Excluir (Review Focus 1):**
    - "Excluir categoria" em Lazer → o toast diz "Lazer excluída. 2 gastos agora contam como Outros." e o histórico mostra esses gastos como Outros;
    - "Desfazer" → os gastos voltam a "Lazer";
  - "Outros" não tem "Excluir categoria";
  - axe sem violações com o formulário aberto.
- [ ] **Step 2:** rodar e ver falhar. Implementar.
  - O formulário abre dentro da seção, no lugar da linha editada (sem diálogo).
  - Ao abrir, o foco vai para o campo nome; ao fechar, volta para "Editar <nome>" ou "Nova categoria".
  - Ícone e cor são `radiogroup`s, com opções de 44px.
- [ ] **Step 3:** rodar `npm test`, mais o e2e de Ajustes (layout e zoom). Commit `feat(ajustes): criar, editar e excluir categorias`.

### Task 6: CSV v2 e demo categorizado

**Files:**
- Modify: `src/lib/csv.ts`, `src/components/SecaoCSV.tsx` (a importação pode criar categorias), `src/lib/dados/demo.ts`, `src/lib/dados/store.ts` (`importarLancamentos` recebe as categorias novas)
- Test: `tests/lib/csv.test.ts`, `tests/lib/dados/demo.test.ts`, `tests/app/ajustes-csv.test.tsx`

**Interfaces:**
- Changes:
  - `exportarCSV(lancamentos, categorias)`;
  - `importarCSV(texto, existentes, categorias): ResultadoImportacao & { categoriasNovas: string[] }`, em que cada válida traz `categoria?: string` (o nome) e a resolução para id acontece no store;
  - `importarLancamentos(ls, categoriasNovas)` cria as categorias novas (ícone `tag`, tom `ardosia`) e resolve os nomes.

- [ ] **Step 1: Testes que falham** (`csv.test.ts`):
  - a exportação tem o cabeçalho `data;tipo;descricao;valor;categoria`, gasto com "Transporte" e entrada com a categoria vazia;
  - a importação de um arquivo v1 (4 colunas) funciona, e todas as válidas ficam sem categoria;
  - **v2 com "saude" e "COMIDA" (Review Focus 2):** resolve para Saúde e Comida, com `categoriasNovas` vazio;
  - "Pet" → `categoriasNovas: ['Pet']`, uma vez só, mesmo que apareça em 3 linhas;
  - a mensagem de cabeçalho inválido passa a "Cabeçalho esperado: data;tipo;descricao;valor (e, opcionalmente, categoria)";
  - ida e volta (exportar → importar num store vazio) preserva a categoria de cada gasto.
- [ ] **Step 2: Testes que falham** (`demo.test.ts`):
  - todos os gastos do demo têm `categoriaId` de `CATEGORIAS_INICIAIS`;
  - `ondeMaisGastei` do demo em 15/12 tem Comida, Mercado e Transporte nas três primeiras posições;
  - a cobertura de 95% continua valendo (teste existente).
- [ ] **Step 3:** rodar e ver falhar. Implementar. No demo, mapear descrição → categoria pela tabela do spec (Barbearia → Compras, Presente de aniversário → Compras, Recarga do bilhete → Transporte).
- [ ] **Step 4:** rodar `npm test`. Commit `feat(csv): coluna categoria (compatível com a v1) e demo categorizado`.

### Task 7: Revisão visual, docs, revisor independente e PR

**Files:**
- Create: `docs/prints/fase-3/depois/*.png`
- Modify: `PRODUCT.md` (Capabilities: categorias e a segunda pergunta; ajustar a linha de "Ainda não decidido" sobre o CSV), `DESIGN.md` (componentes Seletor de categoria e Onde mais gastei), `README.md` (status e formato do CSV v2), `docs/superpowers/plans/2026-12-08-fase-1-mvp.md` (Fase 3 concluída e a frase "fora da tela principal" corrigida)

- [ ] **Step 1:** revisão com as duas skills em 390, 768, 1024 e 1440, nos dois temas e com fonte em 200%. Corrigir o que aparecer, com teste antes.
- [ ] **Step 2:** `npx cross-env PRINTS_DIR=docs/prints/fase-3/depois npm run prints` e comparar com `fase-3/antes`, explicando cada diferença.
- [ ] **Step 3:** atualizar os docs e rodar `npm run lint`, `npm test` e `npm run test:e2e`. Commit `docs: prints antes/depois da Fase 3, PRODUCT, DESIGN e README`.
- [ ] **Step 4:** disparar um **revisor independente** (um agente novo) sobre `main...fase-3`, com o spec, este plano e o Review Focus. Corrigir o que for Crítico ou Importante, cada correção com um teste que falhe antes, e listar o resto.
- [ ] **Step 5:** `git push -u origin fase-3` e `gh pr create --base main --head fase-3`. A descrição traz:
  - o que mudou;
  - uma tabela de prints antes/depois (390, 1024 e 1440 × claro/escuro × 3 telas) com URLs `raw.githubusercontent.com`;
  - como testar;
  - as decisões;
  - os achados da revisão e o que foi corrigido;
  - a linha de atribuição do Claude Code.

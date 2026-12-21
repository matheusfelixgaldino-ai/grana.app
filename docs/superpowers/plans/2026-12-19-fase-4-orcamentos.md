# Fase 4: Orçamentos por categoria — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** orçamento mensal opcional por categoria, com progresso medido contra o tempo do mês, sem mudar o R$ por dia.

**Architecture:** o orçamento é um campo opcional de `Categoria`. Um módulo puro (`src/lib/orcamento/`) calcula estado e textos a partir do gasto do mês e da data. Início e Lançamentos só apresentam o resultado.

**Tech Stack:** Next.js 16, React 19, Tailwind 4, Zustand persist, lucide-react, Vitest + vitest-axe, Playwright + axe.

**Spec:** `docs/superpowers/specs/2026-12-19-fase-4-orcamentos-design.md`

**Status:** aguardando a parada A. O plano segue a **opção A**. Se a B for escolhida, as Tasks 1 a 3 valem iguais e as Tasks 4 e 5 são reescritas.

## Decisões pedidas na parada A

1. Onde aparece: **A** (recomendada) ou **B**.
2. O orçamento não muda o R$ por dia nem a régua (recomendado).
3. Limiares de "Indo rápido": 50% do orçamento usado e 15 pontos à frente do mês.
4. Coral só na frase e no ícone de "Passou do orçamento".

## Global Constraints

- pt-BR em tudo. Comandos multiplataforma. Testes com `npm test -- <arquivo>`, nunca `npx vitest`.
- `frontend-design` e `ui-ux-pro-max` em toda mudança de interface; `dataviz` na barra; `design:ux-copy` nos textos.
- `calcularFolego` e a régua não mudam: `src/lib/folego/` fica sem nenhuma diferença no PR.
- Sem orçamento criado, o Início fica igual ao de hoje.
- Sem barra no Início. Sem selo, tonalidade de fundo ou cartão de aviso para orçamento. Barra sempre neutra.
- Textos de orçamento nunca usam: folgado, limite, apertado, fôlego, cobertura.
- Valores em centavos inteiros. Orçamento > 0 ou ausente. Armazenamento continua `grana:v1`, versão 2.
- AA nos dois temas, toque ≥ 44px, sem rolagem horizontal em 390, 768, 1024 e 1440, nem com fonte em 200%.

## Review Focus

1. **Compra grande no dia 2** (45% do orçamento): sem aviso. Task 1.
2. **Sobra maior que o dinheiro disponível:** a frase diz quanto existe de verdade. Tasks 1 e 5.
3. **Virada do mês com o app aberto:** o gasto volta a zero e o orçamento continua. Task 4.
4. **Excluir categoria com orçamento e desfazer:** o orçamento volta. Task 2.
5. **Categoria com aviso fora das 3 maiores:** aparece na lista. Task 4.

---

### Task 1: Cálculo e frases

**Files:**
- Create: `src/lib/orcamento/config.ts`, `src/lib/orcamento/calculo.ts`, `src/lib/orcamento/textos.ts`
- Test: `tests/lib/orcamento/calculo.test.ts`, `tests/lib/orcamento/textos.test.ts`

**Interfaces:**
- Produces:
  - `CONFIG_ORCAMENTO = { usoMinimo: 0.5, adiantamento: 0.15 }`
  - `type EstadoOrcamento = 'sem-aviso' | 'indo-rapido' | 'passou'`
  - `interface ResumoOrcamento { orcamento: number; gasto: number; restante: number; parteUsada: number; parteDoMes: number; diasRestantes: number; estado: EstadoOrcamento }` (`restante` negativo quando passou)
  - `resumirOrcamento(orcamento: number, gasto: number, hoje: DataISO): ResumoOrcamento`
  - `gastoNoMes(lancamentos: Lancamento[], categorias: Categoria[], categoriaId: string, mes: string, ate: DataISO): number`
  - `fraseInicio(r: ResumoOrcamento): string`
  - `fraseDetalhe(r: ResumoOrcamento, disponivel: number): string`

- [ ] **Step 1: Testes que falham** (`calculo.test.ts`), com orçamento de 20000 salvo indicação:
  - 19/12, gasto 14240 → `'sem-aviso'`, `restante` 5760, `diasRestantes` 13, `parteDoMes` 19/31;
  - 19/12, gasto 16800 → `'indo-rapido'`; 29/12, gasto 16800 → `'sem-aviso'`;
  - 02/12, gasto 9000 (45%) → `'sem-aviso'`; 02/12, gasto 10000 (50%) → `'indo-rapido'`;
  - 19/12, gasto 20000 → `'indo-rapido'`, `restante` 0; gasto 20001 → `'passou'`, `restante` −1;
  - 31/12, gasto 20000 → `'sem-aviso'`;
  - fronteira: 15/06 (50% do mês), orçamento 10000, gasto 6500 → `'indo-rapido'`; 6499 → `'sem-aviso'`. Comparar com inteiros, para a divisão não errar a fronteira;
  - `gastoNoMes` ignora entradas, conta fixa, outro mês e data futura; gasto com categoria excluída conta em `'outros'`.
- [ ] **Step 2: Testes que falham** (`textos.test.ts`): uma asserção para cada linha da tabela "Textos" do spec que tenha frase de Início ou Detalhe, com disponível de 50000; mais:
  - disponível 2000 e restante 5760 → "Sobram R$ 57,60 no orçamento, mas você tem R$ 20,00 até o fim do mês.";
  - disponível 0 → "Sobram R$ 57,60 no orçamento, mas seu dinheiro do mês já está comprometido.";
  - singular: restante 100 → "Sobra R$ 1,00…"; um dia a partir de amanhã → "Ainda falta 1 dia.";
  - nenhuma frase casa com `/folgad|limite|apertad|fôlego|cobertura/i`.
- [ ] **Step 3:** `npm test -- tests/lib/orcamento`. Esperado: FAIL, módulos inexistentes.
- [ ] **Step 4:** implementar. `dia / dias do mês` sai de `diasRestantesNoMes` e `ultimoDiaDoMes`.
- [ ] **Step 5:** `npm test`. Esperado: tudo passando.
- [ ] **Step 6:** commit `feat(orcamento): cálculo contra o tempo do mês e frases`.

### Task 2: Dados, store e demo

**Files:**
- Modify: `src/lib/categorias/catalogo.ts`, `src/lib/dados/store.ts`, `src/lib/dados/demo.ts`
- Test: `tests/lib/dados/store.test.ts`, `tests/lib/dados/demo.test.ts`

**Interfaces:**
- Consumes: `resumirOrcamento`, `gastoNoMes` (Task 1)
- Produces: `Categoria.orcamento?: number`; store `definirOrcamento(categoriaId: string, valor: number | null): void`

- [ ] **Step 1: Testes que falham:**
  - `definirOrcamento('comida', 20000)` grava e não altera `lancamentos`; com `null`, a propriedade deixa de existir no objeto; com 0 ou negativo, nada muda;
  - `removerCategoria` seguido de `restaurarCategoria` devolve o orçamento;
  - reidratar dados da versão 2 sem `orcamento` mantém tudo, e `leituraFalhou()` é `false`;
  - demo: em cada dia de dezembro de 2026 e de fevereiro de 2027, só Comida tem orçamento e o estado é `'sem-aviso'`.
- [ ] **Step 2:** `npm test -- tests/lib/dados`. Esperado: FAIL.
- [ ] **Step 3:** implementar. No demo: `orcamento = gasto do mês ÷ parte do mês`, arredondado para cima em múltiplos de R$ 10,00, com mínimo de R$ 100,00.
- [ ] **Step 4:** `npm test`. Esperado: tudo passando.
- [ ] **Step 5:** commit `feat(orcamento): orçamento na categoria, store e demo`.

### Task 3: Definir em Ajustes

**Files:**
- Modify: `src/components/CampoValor.tsx` (aceita `dica?: string`, ligada por `aria-describedby`), `src/components/Campo.tsx` se necessário, `src/components/FormCategoria.tsx`, `src/components/SecaoCategorias.tsx`
- Test: `tests/app/ajustes-categorias.test.tsx`

**Interfaces:**
- Consumes: `Categoria.orcamento`, `gastoNoMes`
- Produces: `CampoValor` com `dica`; `FormCategoria` com `dicaOrcamento?: string`

- [ ] **Step 1: Testes que falham:**
  - editar Comida, digitar "200" em "Orçamento por mês (opcional)" e salvar → `orcamento` 20000, e a linha mostra "R$ 200,00 por mês" junto da contagem de gastos;
  - apagar o campo e salvar → sem orçamento, sem erro;
  - "abc" → mensagem `ERRO_VALOR`, foco no campo, nada gravado;
  - mudar só a cor mantém o orçamento;
  - com gasto em novembro, a dica é "Em novembro foram R$ 182,40 em Comida."; sem gasto, não há dica; categoria nova não tem dica;
  - axe sem violações com o formulário aberto.
- [ ] **Step 2:** `npm test -- tests/app/ajustes-categorias.test.tsx`. Esperado: FAIL.
- [ ] **Step 3:** implementar. O campo vem depois do Nome e antes do Ícone, para não ficar abaixo da grade.
- [ ] **Step 4:** `npm test`. Esperado: tudo passando. Commit `feat(orcamento): campo em Ajustes › Categorias`.

### Task 4: Início

**Files:**
- Modify: `src/lib/categorias/resumo.ts`, `src/components/OndeMaisGastei.tsx`, `src/app/page.tsx`
- Test: `tests/lib/categorias/resumo.test.ts`, `tests/app/inicio.test.tsx`

**Interfaces:**
- Consumes: `resumirOrcamento`, `fraseInicio`
- Produces: `OndeMaisGastei({ itens, hoje, limite? })`; link da linha `/lancamentos?categoria=<id>#historico`

- [ ] **Step 1: Testes que falham:**
  - sem orçamento, a lista renderiza exatamente os textos de hoje (os testes atuais passam, trocando só o `href`);
  - Comida com orçamento mostra "de R$ 200,00" e não mostra "% dos gastos";
  - "Passou…" e "Indo rápido…" trazem ícone `aria-hidden`; só "Passou…" usa `text-apertado-ink`;
  - a 5ª maior categoria, estourada, aparece depois das 3 maiores sem abrir "Ver todas", e o botão diz "Mostrar menos" quando aberto;
  - virada de 31/12 para 01/01 com o app aberto: sem gastos no mês, estado vazio, e o orçamento continua no store;
  - nenhum `role="meter"` além da régua; o R$ por dia é igual com e sem orçamento.
- [ ] **Step 2:** `npm test -- tests/app/inicio.test.tsx`. Esperado: FAIL.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** `npm test`. Esperado: tudo passando. Commit `feat(orcamento): orçamento no "Onde mais foi este mês"`.

### Task 5: Detalhe da categoria — **parada B depois desta task**

**Files:**
- Create: `src/components/BarraOrcamento.tsx`, `src/components/OrcamentoCategoria.tsx`
- Modify: `src/app/lancamentos/page.tsx`
- Test: `tests/components/BarraOrcamento.test.tsx`, `tests/app/lancamentos.test.tsx`, `e2e/layout.spec.ts`, `e2e/axe.spec.ts`

**Interfaces:**
- Consumes: `resumirOrcamento`, `fraseDetalhe`, `gastoNoMes`, `definirOrcamento`, `CampoValor` com `dica`, `calcularFolego(...).disponivel`
- Produces: `BarraOrcamento({ resumo, hoje, rotulo })`, `OrcamentoCategoria({ categoria })`

- [ ] **Step 1: Testes que falham:**
  - a barra é `role="meter"`, com `aria-valuetext` igual ao do spec; preenchimento com `width` de 71,2% e traço em 61,29%; acima de 100%, `width` de 100%;
  - `?categoria=comida` com orçamento: título "Comida em dezembro", valores, frase e "Mudar orçamento";
  - sem orçamento: "Definir orçamento" abre um campo só no lugar, com foco; salvar mostra a barra e devolve o foco a "Mudar orçamento"; cancelar devolve a "Definir orçamento";
  - "Tirar orçamento" mostra o toast, e Desfazer devolve o valor;
  - sem filtro, nada de orçamento na tela; `adicionarLancamento` em Comida atualiza a barra.
- [ ] **Step 2: e2e que falham:** em 390, tocar em Comida no Início deixa "Comida em dezembro" visível na janela, acima da barra de navegação; em 390 e 1024 com fonte em 200%, sem rolagem horizontal e com o traço dentro da barra; axe nos estados sem aviso, indo rápido e passou, claro e escuro.
- [ ] **Step 3:** `npm test` e `npm run test:e2e`. Esperado: FAIL só nos novos.
- [ ] **Step 4:** implementar. O cartão fica dentro da seção `#historico`, antes da lista. Se a rolagem para a âncora não acontecer depois da hidratação, rolar num efeito ao montar com filtro.
- [ ] **Step 5:** `npm test` e `npm run test:e2e`. Esperado: tudo passando. Commit `feat(orcamento): barra contra o tempo e edição no detalhe da categoria`.
- [ ] **Step 6:** acrescentar aos prints a tela `orcamento` (`/lancamentos?categoria=comida`), gerar `docs/prints/fase-4/depois` e os três estados em 390 e 1440, passar `design:design-critique` e **parar para a revisão do dono**.

## Fase 5: metas de economia (mesmo branch e mesmo PR; spec › "Fase 5")

Sem paradas com prints (decisão do dono em 20/12): a revisão é pela prévia da Vercel, e toda decisão vai para a seção "Decisões" do PR. A Task 5 também não para.

### Task 7: Modelo e cálculo das metas

**Files:** Create `src/lib/metas/calculo.ts`; Modify `src/lib/folego/tipos.ts`, `src/lib/folego/calculo.ts`; Test `tests/lib/metas/calculo.test.ts`, `tests/lib/folego/calculo.test.ts`.

**Interfaces — Produces:**
- `Meta { id; nome; valorMensal; alvo?; pulados?: string[] /* 'AAAA-MM' */ }`
- `metasPendentes(metas, lancamentos, hoje): Meta[]`, `totalGuardado(metaId, lancamentos): number`, `guardadaNoMes(meta, lancamentos, hoje): boolean`, `puladaNoMes(meta, hoje): boolean`, `descricaoGuardar(nome) = "Guardar para <nome>"`
- `calcularFolego({ ..., metas? })` → `ResumoFolego.metasPendentes`; `disponivel = saldo − contas pendentes − metas pendentes`

- [ ] Testes que falham: meta sem guardado no mês é pendente o mês todo; guardado (gasto com `metaId`) no mês ou mês pulado tiram do pendente; no mês seguinte volta; guardar hoje não muda `disponivel` nem `cotaDoDia` (saldo e pendente caem juntos); gasto com `metaId` fica fora do ritmo e do gasto de hoje; sem `metas`, o resultado é o de antes.
- [ ] Implementar e ver passar. Commit `feat(metas): metas pendentes saem antes do R$ por dia`.

### Task 8: Store

**Files:** Modify `src/lib/dados/store.ts`; Test `tests/lib/dados/store.test.ts`.

- [ ] Testes: `adicionarMeta(m, { guardadaEm? })` (o guardado de "Já guardei este mês" entra antes do saldo e não sai dele de novo); `editarMeta`; `removerMeta`/`restaurarMeta(meta, posicao)` mantêm os guardados; `marcarMetaGuardada(id, hoje)`; `pularMeta(id, hoje)`/`desfazerPulo(id, hoje)`; `carregarDemo` e `apagarTudo` deixam `metas: []`; estado gravado sem `metas` continua abrindo (versão 2, sem migração).
- [ ] Commit `feat(metas): metas no armazenamento`.

### Task 9: Interface

**Files:** Create `src/components/SecaoMetas.tsx`, `src/components/FormMeta.tsx`; Modify `src/app/ajustes/page.tsx`, `src/app/page.tsx`, `src/components/ResumoLancamento.tsx`, `src/components/OrcamentoCategoria.tsx`; Test `tests/app/ajustes-metas.test.tsx`, `tests/app/inicio.test.tsx`, `tests/components/ResumoLancamento.test.tsx` (ou o teste que já cobre a linha), `e2e/metas.spec.ts`.

- [ ] Ajustes › "Metas de economia" (depois de Contas fixas): texto curto, lista com progresso (barra neutra quando há alvo), "Criar meta" abre o formulário no lugar; editar, excluir com Desfazer.
- [ ] Início: sem meta, nada muda (teste de igualdade das seções); com meta pendente, a linha entra em "Ainda vence este mês" com "Marcar como guardado" e "Pular este mês" (Desfazer); a frase "As contas do mês já passam do seu saldo." vira "As contas e metas do mês…" quando há meta pendente.
- [ ] Histórico: cofrinho neutro e "Meta · data".
- [ ] e2e: 390 e 1440, fonte a 200%, axe claro/escuro com meta.
- [ ] Commit `feat(metas): metas em Ajustes, no Início e no histórico`.

### Task 6: Qualidade, documentos e PR (fases 4 e 5)

- [ ] **Step 1:** atualizar PRODUCT.md, DESIGN.md, README (status) e o roadmap, conforme o spec.
- [ ] **Step 2:** `impeccable` (audit, depois polish) e `design:accessibility-review`; corrigir os achados com teste.
- [ ] **Step 3:** `superpowers:requesting-code-review`, respondido com `superpowers:receiving-code-review`.
- [ ] **Step 4:** `npm run lint`, `npm run tipos`, `npm test` e `npm run test:e2e`. Esperado: tudo passando. `git diff main -- src/lib/folego` só com as metas (Fase 5).
- [ ] **Step 5:** PR `fase-4` → `main` com prints e decisões. O merge é do dono.

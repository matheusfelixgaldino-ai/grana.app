# flaky: Vitest failed to find the current suite

**Status:** aberta · **Bloqueia:** criação do workflow de CI (Fase 6) · **Aberta em:** 2026-12-08, durante a Fase 1

## Sintoma

Às vezes `npx vitest run` falha antes de rodar qualquer teste, apontando para o `afterEach` de `tests/setup.ts`:

```
FAIL  tests/<arquivo>.test.ts [ tests/<arquivo>.test.ts ]
Error: Vitest failed to find the current suite. One of the following is possible:
- "vitest" is imported directly without running "vitest" command
- "vitest" is imported inside "globalSetup" ...
- "vitest" is imported inside Vite / Vitest config file
 ❯ tests/setup.ts:6:1
 Test Files  1 failed (1)
      Tests  no tests
```

## O que já se sabe

| Ocorrência | Contexto | Reproduziu? |
|---|---|---|
| 1 | Task 1: primeira execução de `npm run lint && npm test && npm run build`, logo depois de editar `layout.tsx`, `page.tsx` e `manifest.ts` | Não. As 5 execuções seguintes passaram, inclusive `lint` seguido de `test` |
| 2 | Task 3: `vitest.config.ts` renomeado para `vitest.config.mts`, para silenciar o aviso do Vite "ESM syntax in a file loaded as CommonJS" | **Sim, 3 de 3.** Ao voltar para `.ts`, parou |
| 3 | Task 3: primeira execução logo depois de criar `src/lib/folego/*.ts` | Não. As 7 execuções seguintes passaram, inclusive depois de apagar `node_modules/.vite`, `.vite-temp` e `.vitest-cache` |

| 4–6 | Task 5: três primeiras execuções de `tests/components` (primeiro teste a importar `axe` de `vitest-axe` e `lucide-react`), duas antes e uma depois de criar os componentes | Sim por 3 execuções, depois parou. Rodando **um arquivo só**, apareceu outro erro: `Invalid Chai property: toHaveNoViolations` |

### Achado relacionado (corrigido na Task 5)

`node_modules/vitest-axe/dist/extend-expect.js` é um **arquivo vazio** na 0.1.0: `import 'vitest-axe/extend-expect'` não registra nada. Corrigido em `tests/setup.ts` com `expect.extend(axeMatchers)` (de `vitest-axe/matchers`) e tipos em `tests/vitest-axe.d.ts`. Depois disso: **20 de 20 execuções verdes** da suíte completa (51 testes), limpando `node_modules/.vite`, `.vite-temp` e `.vitest-cache` a cada 4.

**Mas isso não prova a causa do flaky.** Ao voltar o setup antigo por um momento, 4 execuções com cache frio mostraram só a falha do matcher, sem "failed to find the current suite". A causa continua desconhecida; a hipótese 3 está enfraquecida e as hipóteses 1 e 2 seguem abertas. Pela ordem das ocorrências, o padrão mais consistente é a **primeira execução depois de arquivos novos** (hipótese 2).

- Versões: Vitest 5.1.2, Vite (embutido no Vitest 5), `vitest-axe` 0.1.0 (peer `vitest >=0.16`), `@testing-library/jest-dom` 8 (`/vitest`), Node 24.14.1, Windows 10 e Git Bash.
- `npm ls vitest` mostra uma cópia só (`deduped`), então não há duas versões instaladas.
- O erro é o que o Vitest emite quando `afterEach` roda fora do contexto do runner. Isso indica que o setup file foi avaliado com uma **instância diferente** do módulo `vitest`, ou fora da coleta.

## Hipóteses a testar (com systematic-debugging, antes do CI)

1. **Instância duplicada por caminho com letra de drive diferente** (`C:/dev/...` e `c:/dev/...`). O shell do VS Code começa em `c:\dev\grana.app`, enquanto o Vitest mostra `RUN v5.1.2 C:/dev/grana.app`. Se o setup file e o runner resolverem `vitest` por caminhos que diferem só na caixa, o Node os carrega como dois módulos. O caso `.mts`, que carrega o config pelo loader nativo, reforça essa hipótese. Teste: rodar a partir de `C:\` e de `c:\` e comparar; registrar `import.meta.url` de `vitest` no setup.
2. **Re-otimização de dependências no meio da execução**: o Vite descobre uma dependência nova, re-empacota e recarrega o worker. Teste: `DEBUG=vite:deps` na primeira execução depois de um arquivo novo.
3. **`vitest-axe` 0.1.0** (antigo, faz `extend-expect` com o próprio import de `vitest`). Teste: remover o import do setup e repetir 20 vezes.

## Se a causa não aparecer

Rodar a suíte 20 vezes seguidas (`for i in $(seq 20); do npx vitest run; done`), medir a frequência e levar opções ao dono do produto. Candidatas: fixar a caixa do caminho no CI (Linux não tem esse problema de caixa), trocar `vitest-axe` por `axe-core` direto, ou `retry` só para falhas de coleta (último recurso, porque esconde o problema).

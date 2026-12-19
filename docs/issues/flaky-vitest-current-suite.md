# flaky: Vitest failed to find the current suite

**Status:** resolvida em 18/12/2026 para `npm test` · **Aberta em:** 2026-12-08, durante a Fase 1

## Causa e correção (18/12/2026)

**Causa:** a letra do drive. Quando o Vitest é iniciado por um caminho com `c:\` minúsculo, o Node carrega **duas cópias** dele. O Node guarda módulos por URL, e `file:///c:/dev/...` e `file:///C:/dev/...` são URLs diferentes para o mesmo arquivo. O runner registra a suíte numa cópia, e o `afterEach` de `tests/setup.ts` procura na outra: "failed to find the current suite".

O segundo caminho entra por dois lugares:

1. O avaliador de módulos do Vitest, que monta o caminho a partir da raiz do projeto, que aparece com `C:`, e não da pasta de onde ele mesmo foi carregado.
2. `@testing-library/jest-dom/vitest`, que o Node carrega por `C:` e que importa `vitest` por conta própria. Por isso corrigir só a linha do Vitest não basta: num teste em memória, 103 de 257 testes continuaram falhando com `Invalid Chai property`.

**Por que parecia intermitente:** não é. Com `c:` falha sempre; com `C:` passa sempre. O que mudava era a caixa da pasta herdada pelo shell:

| Shell | Pasta que o Node recebe |
|---|---|
| Prompt de Comando | a que foi digitada ou herdada; `cd /d c:\...` mantém `c:` |
| PowerShell | sempre `C:` |
| Git Bash depois de um `cd` | `C:` |
| Git Bash sem `cd`, aberto pelo VS Code | herda `c:` |

Isso explica as "janelas" (a pasta do terminal voltava para `c:` entre comandos) e por que o PowerShell sempre passava. Nos registros das sessões antigas, os comandos do Git Bash com `cd` no próprio comando não falharam nenhuma vez em 6, e os do PowerShell, nenhuma em 13. Os do Git Bash sem `cd` falharam 46 vezes em 147. A leitura mais provável para as 101 que passaram é que a sessão já estava em `C:`, por causa de um `cd` anterior; os registros não guardam a caixa da pasta, então isso é inferência.

**Correção:** `npm test` inicia o Vitest por `scripts/vitest.mjs`, que usa os caminhos na caixa real do disco. Não muda isolamento, pool nem configuração dos testes. Ele cobre também o nome da pasta em outra caixa (`C:\DEV`), que duplicava o React pelo mesmo motivo.

**Limite:** `npx vitest` direto, com a pasta em `c:`, continua falhando. Use `npm test -- <arquivo>`.

**Verificação:** `node scripts/verificar-caixa-do-caminho.mjs` roda `npm test` com a pasta escrita em quatro caixas, e o CI a executa no Windows. As quatro passam depois da correção. Antes dela, a letra do drive em minúscula falhou aqui e no CI; o nome da pasta em outra caixa falhou aqui (esse caso entrou na verificação depois da primeira execução do CI).

### Medições

Suíte completa, com `node scripts/repetir-testes.mjs N`. Cada célula é falhas/execuções.

| Cenário | Pasta no Node | Antes | Depois |
|---|---|---|---|
| Prompt de Comando, `cd /d c:\...` | `c:` | **10/10** | 0/20 |
| Git Bash herdando `c:` | `c:` | **10/10** | 0/20 |
| Prompt de Comando, `cd /d C:\...` | `C:` | 0/10 | 0/10 |
| Git Bash, `cd /c/dev/grana.app` | `C:` | 0/10 | 0/10 |
| Git Bash herdando `C:` | `C:` | 0/10 | 0/10 |
| PowerShell, `Set-Location c:\...` | `C:` | 0/10 | 0/10 |
| PowerShell, `Set-Location C:\...` | `C:` | 0/10 | 0/10 |
| PowerShell herdando `c:` | `C:` | 0/10 | 0/10 |
| Em `c:`, criando um teste e editando outro antes de cada execução | `c:` | não medido | 0/20 |

No GitHub Actions, com o caminho normal, a suíte já passava 20 de 20 no Linux e no Windows **antes** da correção. A verificação da caixa do caminho reproduziu a falha no Windows do CI (`d:\` falhou, `D:\` passou), o que descarta algo específico desta máquina, como antivírus ou VS Code.

### Hipóteses testadas

| Hipótese | Resultado |
|---|---|
| Letra do drive em caixa diferente | **Confirmada** |
| Diferença de versão do Node, `PATH` ou `npx` entre os shells | Descartada: são os mesmos |
| `npm test` × `npx vitest run` | Descartada: os dois falham em `c:` e passam em `C:` |
| Cache de resultados e cache de módulos | Descartada como causa: a falha não depende deles |
| Arquivos recém-criados, antivírus, indexador, `next dev` | Descartada: a falha só segue a caixa do caminho |

A hipótese 1 da lista original estava certa e foi descartada por engano em dezembro: o teste da época trocava a pasta com `cd c:/...` no Git Bash, que converte para `C:` e nunca testou a minúscula.

### No Vitest

É um bug conhecido e aberto: [vitest-dev/vitest#10692](https://github.com/vitest-dev/vitest/issues/10692) e [#11872](https://github.com/vitest-dev/vitest/issues/11872). Quando sair a correção, dá para testar a volta de `npm test` para `vitest run` com a verificação acima.

### Caches religados (19/12/2026)

`cache: false` e `fsModuleCache: false` foram ligados em `vitest.config.ts` por uma causa errada e saíram: o Vitest voltou ao padrão, com os dois caches ligados. Medição da suíte completa, 20 execuções por linha, nesta ordem:

| Caches | Pasta | Falhas | Tempo médio | Mediana |
|---|---|---|---|---|
| Desligados | `c:` | 0/20 | 29,4 s | 28,4 s |
| Ligados | `c:` | 0/20 | 27,4 s | 27,3 s |
| Ligados | `C:` | 0/20 | 27,4 s | 27,5 s |
| Desligados | `C:` | 0/20 | 27,8 s | 27,9 s |
| Ligados, criando um teste e editando outro antes de cada execução | `c:` | 0/20 | 31,3 s | 30,0 s |

O ganho de tempo é pequeno: de 0,4 a 1,1 s na mediana, em cerca de 28 s. O primeiro bloco inclui uma execução inicial de 41,6 s, que puxa a média dele para cima. O Vitest mostra o porquê: metade do tempo é montar o jsdom, e transformar os arquivos, que é o que o cache de módulos evita, são só 2%.

A última linha usa a receita que, em 09/12, parecia provar que o cache de resultados era a causa. Com o caminho corrigido, ela não falha.

---

# Histórico da investigação (até 17/12/2026)

Mantido como registro. As conclusões abaixo foram substituídas pela seção acima.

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

### Investigação da Task 6 (estado preso reproduzível)

Na Task 6 o erro passou a acontecer **em todo arquivo, até `tests/lib/datas.test.ts`**, por várias execuções seguidas. Com isso:

- **Apagar só `node_modules/.vitest-cache` resolve na hora**, e devolver a cópia desse cache traz a falha de volta (testado uma vez: causa confirmada naquele momento). O `.vitest-cache` é o `fsModuleCache` do Vitest 5 (ligado por padrão; "cache transformed modules on the file system and reuse them between reruns").
- O cache ruim tinha 18 módulos e um mapa `externalized` com entradas antigas (por exemplo, `vitest-axe/extend-expect.js`, de um setup anterior). O código transformado de `tests/setup.ts` e os metadados `vitestCache` eram **idênticos** aos do cache bom.
- Remover uma entrada do `externalized` por vez não resolveu, mas esvaziar o `externalized` inteiro resolveu.
- Minutos depois, **o mesmo cache ruim passou 4 de 4**. Então o conteúdo do cache sozinho não determina a falha; há um segundo fator que muda com o tempo (candidatos: `node_modules/.vite` e `.vite-temp`, que não foram resetados nos experimentos, ou mtimes dos arquivos-fonte em relação ao cache).
- Armadilha para quem continuar a investigação: o Git Bash converte argumentos começando com `/` (por exemplo, `/tests/setup.ts`) em caminhos do Windows, e isso invalidou parte da bisseção. Passe esses caminhos dentro do script ou use `MSYS_NO_PATHCONV=1`.

- Mais 3 ocorrências na Task 6, todas na primeira execução depois de criar vários arquivos (telas e testes) ou de reescrever arquivos de teste com `sed -i`/Python. Na primeira, a segunda execução já passou sem mexer em nada.
- **Receitas que NÃO reproduziram** (3 tentativas cada): editar o conteúdo de um teste e rodar; criar um teste novo, rodar, apagá-lo e rodar.
- Um cache gravado logo depois de uma ocorrência está guardado em `.superpowers/sdd/2026-12-08-fase-1-mvp/cache-ruim` e `cache-suspeito` (git-ignorado), para retomar a investigação.

**Contorno antigo (obsoleto):** apagar o cache e rodar de novo.

**Opções a levar ao dono do produto se a causa não aparecer:**
1. `test.fsModuleCache: false` no `vitest.config.ts`. Perde a aceleração de cold start, mas ela é irrelevante no CI, que começa sem cache.
2. Manter o cache, mas apagá-lo no início do script de teste (`rimraf node_modules/.vitest-cache && vitest run`).
3. Reportar ao Vitest com a reprodução (cache ruim guardado), mantendo a opção 1 até a correção.

- Versões: Vitest 5.1.2, Vite (embutido no Vitest 5), `vitest-axe` 0.1.0 (peer `vitest >=0.16`), `@testing-library/jest-dom` 8 (`/vitest`), Node 24.14.1, Windows 10 e Git Bash.
- `npm ls vitest` mostra uma cópia só (`deduped`), então não há duas versões instaladas.
- O erro é o que o Vitest emite quando `afterEach` roda fora do contexto do runner. Isso indica que o setup file foi avaliado com uma **instância diferente** do módulo `vitest`, ou fora da coleta.

## Hipóteses a testar (com systematic-debugging, antes do CI)

1. **Instância duplicada por caminho com letra de drive diferente** (`C:/dev/...` e `c:/dev/...`). O shell do VS Code começa em `c:\dev\grana.app`, enquanto o Vitest mostra `RUN v5.1.2 C:/dev/grana.app`. Se o setup file e o runner resolverem `vitest` por caminhos que diferem só na caixa, o Node os carrega como dois módulos. O caso `.mts`, que carrega o config pelo loader nativo, reforça essa hipótese. Teste: rodar a partir de `C:\` e de `c:\` e comparar; registrar `import.meta.url` de `vitest` no setup.
2. **Re-otimização de dependências no meio da execução**: o Vite descobre uma dependência nova, re-empacota e recarrega o worker. Teste: `DEBUG=vite:deps` na primeira execução depois de um arquivo novo.
3. **`vitest-axe` 0.1.0** (antigo, faz `extend-expect` com o próprio import de `vitest`). Teste: remover o import do setup e repetir 20 vezes.

## Se a causa não aparecer

Rodar a suíte 20 vezes seguidas (`for i in $(seq 20); do npx vitest run; done`), medir a frequência e levar opções ao dono do produto. Candidatas: fixar a caixa do caminho no CI (Linux não tem esse problema de caixa), trocar `vitest-axe` por `axe-core` direto, ou `retry` só para falhas de coleta (último recurso, porque esconde o problema).

## Causa encontrada (2026-12-09)

**Receita que reproduz sempre:** com a suíte verde, crie um arquivo de teste novo qualquer (por exemplo, `tests/_novo.test.ts` com um `it` simples) e rode `npx vitest run`. **Todas** as suítes falham com "failed to find the current suite"; apagando o arquivo, volta a passar. Isso explica as ocorrências da Fase 1: elas vinham sempre depois de criar arquivos de teste novos (ou de mudanças em vários arquivos).

| Variante (com o arquivo de teste novo) | Resultado |
|---|---|
| Config padrão | falha (todas as tentativas) |
| `fsModuleCache: false` (cache de módulos desligado) | **falha**: o `.vitest-cache` não é a causa |
| `npx vitest run --no-cache` | passa |
| Apagar só `node_modules/.vite` (onde fica `vitest/<hash>/results.json`) antes de rodar | passa |
| `test.cache: false` no config, cache de módulos ligado | **passa 8 de 8**, incluindo a receita original (reescrever 6 testes + criar 1) |
| `test.cache: false`, 20 execuções seguidas sem mudanças | **20 de 20 verdes** |

**Causa:** o **cache de resultados** do Vitest (`test.cache`, padrão `true`). Ele guarda a duração e o status de cada arquivo para ordenar a próxima execução, e um arquivo de teste que não está nesse cache leva a execução inteira ao erro. O mecanismo interno (por que a ordem afeta o contexto do `afterEach` no setup) não foi investigado; vale reportar ao Vitest com a receita acima.

O que a investigação anterior acertou e errou: apagar `.vitest-cache` "resolvia" porque a execução seguinte regravava o cache de resultados com o arquivo novo incluído. O cache de módulos era um suspeito errado.

**Correção aplicada:** `cache: false` em `vitest.config.ts`. Custo: o Vitest deixa de rodar primeiro os arquivos que falharam ou demoraram mais da última vez, o que é irrelevante numa suíte de ~10 s. No CI isso não muda nada, porque ele começa sem cache.

**Para o CI (Fase 6+):** manter `cache: false` e incluir no workflow um passo que cria um teste temporário e roda a suíte, como teste de regressão desta issue.

## Reincidência com `cache: false` (2026-12-09, mais tarde)

A correção acima **não fechou a issue**. Com `cache: false` o erro voltou (logs em `.superpowers/sdd/2026-12-08-fase-1-mvp/flaky-com-cache-false*.log`), e foi adicionado `fsModuleCache: false`. Mesmo com os dois caches desligados, mais duas ocorrências:

| Quando | Contexto | Reproduziu? |
|---|---|---|
| 01:32 | Primeira execução logo depois de interromper (TaskStop) um laço de execuções. A execução interrompida tinha workers mortos ao iniciar (código 3221225794 = `0xC0000142`, artefato da interrupção) | Não. A seguinte deu o erro esperado do RED |
| 01:38–01:39 | Primeira suíte completa depois de criar `AvisoDemo.tsx`, `demo.ts` e editar `layout.tsx`, logo após `tsc` e `eslint` | **Sim, 7 execuções seguidas** (todas as suítes falhando), inclusive com arquivos novos de teste. A partir de 01:40, **a mesma receita passou** sem mexer em nada |

**Receitas que NÃO reproduziram** com os dois caches desligados: teste novo isolado; teste novo importando módulo inexistente; teste novo importando módulo novo de `src` (por `@/` e caminho relativo); arquivo criado pela ferramenta Write; duas suítes completas em paralelo (3 rodadas); só `tests/lib` em paralelo (3 rodadas). `node_modules/.vite` estava vazio e nenhum arquivo da raiz mudou na janela da falha.

**Leitura atual:** a falha vem em **janelas de tempo** (minutos), não de um arquivo específico. Cache de resultados e cache de módulos estão descartados como causa única. Hipóteses abertas: estado do sistema de arquivos do Windows (antivírus/indexador segurando arquivos recém-criados; o Defender examina arquivos novos), o `next dev` do usuário recompilando em paralelo, e a hipótese 1 (caixa da letra do drive).

**Próximo passo antes do CI:** a validação que conta é no Linux do GitHub Actions. O workflow da Fase de CI deve rodar a suíte 20 vezes num job de verificação inicial; se passar, fica só a execução normal. Se o erro aparecer no Linux, a hipótese do Windows cai e isto vira bug report para o Vitest.

**Medição pedida pelo dono do produto (2026-12-09, 01:46–01:51):** com `cache: false` + `fsModuleCache: false`, árvore parada, **20 de 20 execuções seguidas verdes** (log em `.superpowers/sdd/2026-12-08-fase-1-mvp/flaky-20x-limpo.log`). Critério do CI atendido no Windows; a falha em janelas continua sem causa, por isso o job de verificação no Linux acima continua valendo.

**Mais uma ocorrência (02:1x, passada de correções da revisão final):** "failed to find the current suite" em `npx vitest run tests/app`, logo depois de editar `Desfazer.tsx`; a execução seguinte passou (29/29). Log em `.superpowers/sdd/2026-12-08-fase-1-mvp/flaky-fix8-*.log`. Atenção ao ler os logs: nessa mesma passada, três "no tests" foram erros meus (sintaxe), não o flaky; só conta como ocorrência a mensagem "failed to find the current suite".

**Janela às ~02:2x (fechamento do branch):** `npm test` falhou 2 vezes seguidas (todas as 15 suítes), minutos depois de `next build` e de várias edições em `src` com o `next dev` do usuário rodando (Turbopack, processos de pool ativos). Durante a janela: um arquivo isolado passava (com `C:` e `c:`), e quando a janela fechou tudo passou (inclusive `npm test` 3/3). `npm` × `npx` descartado. **Padrão das janelas:** todas vieram logo depois de edições em `src` e/ou `next build` com o `next dev` rodando. Hipótese principal agora: o `next dev`/`next build` mexendo em arquivos (por exemplo `.next`, `next-env.d.ts`, `tsconfig.json`) enquanto o Vitest sobe. O CI no Linux, sem `next dev`, testa isso.

## 2026-12-14: a hipótese do `next dev` caiu

- O erro apareceu **sem nenhum processo node rodando** (conferido na hora com `Get-CimInstance Win32_Process`). O `next dev` e o `next build` em paralelo não são a causa.
- Frequência alta nesta sessão: 7 janelas em cerca de 1 h, quase sempre na primeira execução depois de editar um teste ou um componente. Cada janela durou de ~30 s a ~1 min, com 1 a 4 execuções seguidas falhando, às vezes em todos os arquivos, inclusive `tests/lib/datas.test.ts`, que ninguém tinha editado.
- Não reproduziu de propósito: `touch` num teste (só a data de modificação), acrescentar um comentário num teste e tirar ou repor o `CLAUDE.md`.
- Logs em `.superpowers/sdd/fase-1-pendencias/flaky-*.log`.
- **Leitura atual:** algo do sistema no Windows nos segundos depois de uma escrita em disco (antivírus examinando arquivos novos, indexador ou o próprio VS Code). O CI no Linux é o teste decisivo; se lá ficar verde em 20 execuções seguidas, o problema é deste ambiente Windows.

## Reincidência na Fase 3 (15–17/12/2026)

Com `cache: false` e `fsModuleCache: false` ligados, o erro voltou várias vezes. Detalhes no comentário da issue #2. A pista nova mais forte:

- Num período em que **toda** execução pelo Git Bash falhava (até `tests/lib/datas.test.ts`, por mais de 4 minutos e com esperas de 30 s), a mesma execução pelo **PowerShell** passou na hora, várias vezes seguidas. Os dois rodavam no mesmo diretório e com a mesma versão do Node.
- Isso reforça uma diferença de ambiente entre os shells (variáveis, `TEMP`, conversão de caminhos do MSYS, caixa da letra do drive) e enfraquece a hipótese "tempo desde a última escrita".
- Contorno usado até o fim da Fase 3: rodar o Vitest pelo PowerShell.

**Próximo passo:** mini-fase dedicada, depois do PR da Fase 3 e antes da Fase 4 (decisão do dono do produto, 17/12/2026).

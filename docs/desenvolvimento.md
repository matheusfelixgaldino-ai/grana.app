# Desenvolvimento

[← Voltar ao README](../README.md)

Precisa do Node 24.

## Rodar e testar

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

Para rodar só uma parte dos testes, passe o caminho depois de `--`: `npm test -- tests/lib`. No Windows, prefira `npm test` a `npx vitest`: com a pasta aberta como `c:\` (minúscula, comum no terminal do VS Code), `npx vitest` falha com "failed to find the current suite" ([issue #2](issues/flaky-vitest-current-suite.md)).

Para rodar os testes e2e com outro checkout usando a porta 3200, troque a porta:

```
npx cross-env PORTA_E2E=3300 npm run test:e2e
```

Outras verificações, as mesmas do CI (Linux e Windows):

```
npm run lint
npm run tipos
npm run test:repetir
```

`npm run test:repetir` roda a suíte 20 vezes seguidas e conta as falhas; `npm run test:repetir -- 5` roda 5.

## Prints das telas

Para gerar os prints de todas as telas (390, 1024 e 1440px, claro e escuro), numa pasta à sua escolha, e as imagens do README:

```
npx cross-env PRINTS_DIR=docs/prints/telas npm run prints
npx cross-env README_PRINTS=1 npm run prints:readme
```

## Publicação

A Vercel publica [grana-app-chi.vercel.app](https://grana-app-chi.vercel.app) a cada merge na `main`. Cada PR ganha uma prévia, com o link comentado no próprio PR.

## Apresentação (`/sobre`)

A página `/sobre` apresenta o grana.app para quem ainda não usa: a conta do R$ por dia feita na própria página, no mesmo cartão roxo do Início, capturas reais do app com os dados de exemplo (no tema em uso) e os três estados da régua. O tema escolhido nela vale também no app. "Abrir o app" leva a `/`; "Ver com dados de exemplo" leva a `/?exemplo`, que carrega o demo só se ainda não houver dados neste navegador. Com o exemplo já aberto, recarrega o exemplo com a data de hoje se a pessoa não lançou nem mudou nada nele; se lançou ou mudou, só abre o app. Ao sair do exemplo, quem lançou ou mudou algo nele escolhe entre levar isso e começar do zero. A apresentação fica no grupo de rotas `src/app/(site)` e não mostra a navegação do app; as telas do app ficam em `src/app/(app)` (toda rota nova do app entra nesse grupo).

Para regerar as capturas do app usadas na apresentação (`public/sobre/`) e a imagem de compartilhamento (`src/app/(site)/sobre/opengraph-image.png`), e depois os prints da página:

```
npx cross-env CAPTURAS=1 npm run capturas:sobre
npx cross-env PRINTS_DIR=docs/prints/sobre npm run prints:sobre
```

As capturas saem nos dois temas, sem a faixa "Você está vendo dados de exemplo". Se o tamanho de alguma mudar, atualize-o em `src/components/sobre/Captura.tsx` (um teste confere). Para ver uma captura nova no navegador depois de já ter aberto a página, limpe antes o cache de imagens com `npx rimraf .next/cache/images`.

Os ícones do app (`public/icons/` e `src/app/icon.png`) saem de `node scripts/gerar-icones.mjs`.

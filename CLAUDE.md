@AGENTS.md

# Regras do projeto

- **Idioma:** responda sempre em português (Brasil), inclusive em resumos, commits explicados e descrições de PR/issues.
- **Interface:** toda mudança de interface (telas, componentes, estilos, textos de UI) usa as skills `frontend-design` e `ui-ux-pro-max`. Ao entregar, diga em uma linha onde cada uma foi aplicada.
- **Mapa de skills** (além das duas de interface, que continuam valendo em toda mudança de interface):
  - **Fim de toda fase, antes do PR:** `impeccable` (audit e depois polish), `design:accessibility-review` (WCAG 2.1 AA) e `superpowers:requesting-code-review`; os achados são respondidos com `superpowers:receiving-code-review`.
  - **Todo texto novo de interface:** `design:ux-copy`, no tom da persona do `PRODUCT.md`.
  - **Paradas de revisão com prints:** `design:design-critique`.
  - **Gráficos e barras de progresso:** `dataviz`.
  - **Fechamento de branch:** `superpowers:finishing-a-development-branch`. O merge é decisão do usuário.
  - Se uma skill do mapa não carregar, avise em vez de seguir sem ela.
- **Comandos:** o terminal do usuário é o Prompt de Comando do Windows; instruções e scripts usam comandos multiplataforma (por exemplo, `npx rimraf` em vez de `rm -rf`).
- Fontes da verdade: `PRODUCT.md` (produto), `DESIGN.md` (design), `docs/superpowers/plans/` (planos).

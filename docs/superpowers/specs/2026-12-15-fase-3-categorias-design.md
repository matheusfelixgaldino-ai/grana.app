# Fase 3: categorias personalizáveis (design)

## Intenção

Hoje cada gasto é só uma descrição e um valor. Esta fase dá a cada gasto uma categoria, com nome, ícone e cor, e mostra no Início **onde o dinheiro mais foi neste mês**. A pessoa da persona (18–28 anos, renda baixa ou irregular) ganha uma pista concreta de onde apertar, sem planilha.

O número do dia e a régua continuam sendo a primeira resposta do app. Categoria é a segunda leitura: ajuda a agir quando a régua diz "apertado", mas nunca compete com o número.

## Conflito com o PRODUCT.md (decisão do dono do produto)

O PRODUCT.md diz que o app "não começa por categorias" (Positioning) e que "Tempo é a unidade" (princípio 2). O roadmap da Fase 1 ainda diz que, na Fase 3, "as categorias ficam fora da tela principal".

O pedido da Fase 3 traz "Onde mais gastei" para o Início. Proposta: atualizar o PRODUCT.md assim:

- **Positioning** continua igual: o app *começa* pelo tempo.
- **Capabilities** ganha a segunda pergunta, "onde mais foi meu dinheiro este mês?". Ela aparece no Início **depois** do número, da régua e da ação primária.
- O **roadmap** troca "fora da tela principal" por "abaixo da dobra no celular e na coluna de apoio no desktop".

## Metas

- Categorias com nome, ícone e cor; editáveis, com um conjunto inicial pensado para a persona.
- Escolher a categoria ao registrar um gasto com o mínimo de atrito no celular.
- "Onde mais gastei" no Início, no celular e na coluna da direita do desktop.
- O CSV ganha a coluna `categoria` e continua lendo arquivos da v1.
- Modo demo com categorias realistas.

## Não metas

- Orçamento por categoria (Fase 4) e gráficos de pizza, de barras ou ao longo do tempo.
- Categoria em entradas: entradas não têm categoria.
- Categoria em contas fixas: o pagamento de uma conta fixa não entra no "Onde mais gastei", porque as contas já têm a própria seção.
- Subcategorias e etiquetas.

## Antimetas (falha mesmo se funcionar)

- Categoria vira obrigatória e registrar um gasto fica mais lento do que hoje.
- O Início vira um painel de relatório: barra empilhada, rosca, percentuais grandes ou um segundo número em Bricolage.
- A cor de uma categoria lembra um estado da régua (coral, menta, lavanda) e a pessoa lê "Lazer" como alerta.
- Excluir uma categoria apaga ou altera gastos sem volta.

## Conjunto inicial (proposta)

Base: os gastos típicos da persona no modo demo (ônibus, lanche, iFood, mercado, farmácia, cinema, barbearia, presente, recarga do bilhete).

| Categoria | Ícone (Lucide) | Cor | Exemplos |
|---|---|---|---|
| Comida | `UtensilsCrossed` | âmbar | lanche, iFood, café, padaria, açaí |
| Mercado | `ShoppingBasket` | oliva | compras do mês |
| Transporte | `Bus` | azul | ônibus, Uber, recarga do bilhete |
| Lazer | `Ticket` | magenta | cinema, rolê, show |
| Saúde | `Pill` | azul | farmácia, consulta |
| Estudos | `GraduationCap` | oliva | curso, xerox, material |
| Compras | `ShoppingBag` | magenta | roupa, presente, barbearia |
| Outros | `Tag` | ardósia | o resto, e tudo o que não tem categoria |

- **Assinaturas fica de fora do conjunto inicial.** No grana.app, streaming e academia são contas fixas e já saem do cálculo antes da divisão por dia. Uma categoria "Assinaturas" convidaria a registrar o mesmo valor duas vezes. Quem quiser pode criar.
- **"Outros" é fixa:** dá para trocar o nome, o ícone e a cor, mas não dá para excluir. Ela é o destino de tudo o que não tem categoria.

## Cores das categorias

São cinco tons fora das faixas reservadas: coral 8° (alerta), menta 161° (folgado), lavanda 258° (no limite) e berinjela 282° (marca). Cada tom tem quatro valores: `ink` (ícone e texto no claro), `tint` (fundo do ícone no claro), `night` e `night-tint` (no escuro).

| Tom | ink | tint | night | night-tint | Matiz | Contraste do ink: branco / paper / tint | Contraste do night: surface / tint |
|---|---|---|---|---|---|---|---|
| âmbar | #8A5A00 | #FBF0D9 | #F2C46B | #3A2C12 | 39° | 5,93 / 5,41 / 5,24 | 10,77 / 8,32 |
| oliva | #5A6812 | #EEF2D5 | #C5D67A | #2B3115 | 70° | 6,13 / 5,60 / 5,34 | 11,09 / 8,55 |
| azul | #1F5FA8 | #E3EEFA | #8DBDF2 | #16273D | 212° | 6,44 / 5,87 / 5,48 | 8,94 / 7,68 |
| magenta | #A02C7A | #F9E4F1 | #F29AD3 | #3D1A33 | 320° | 6,70 / 6,11 / 5,55 | 8,64 / 7,42 |
| ardósia | #4F5D6B | #E9EDF1 | #B5C1CC | #262C33 | 210° | 6,75 / 6,16 / 5,74 | 9,58 / 7,69 |

- Todos passam AA (≥ 4,5:1) para texto, nos dois temas.
- **Categoria nunca é identificada só pela cor:** a forma mínima é sempre ícone + nome. A cor só pinta o ícone e o fundinho dele, nunca o nome nem o valor.
- Tons se repetem entre categorias, porque o ícone e o nome são o que as distingue. Ao criar uma categoria, a pessoa escolhe entre os cinco tons, todos com o nome escrito.

## Dados

- `Categoria { id, nome, icone: ChaveIcone, cor: ChaveCor }`. O id de "Outros" é a constante `'outros'`.
- `Lancamento.categoriaId?: string`, só em gastos.
- **Regra de leitura:** um gasto sem `categoriaId`, ou com o id de uma categoria que não existe mais, conta como "Outros".
- **Excluir uma categoria** só remove a categoria. Os gastos mantêm o `categoriaId` e passam a ser lidos como "Outros". Nenhum gasto é reescrito, e o "Desfazer" (o mesmo padrão de toast de hoje) devolve a categoria com todos os gastos de volta.
  - O aviso diz quantos gastos passaram: "Lazer excluída. 12 gastos agora contam como Outros."
  - O efeito colateral aceito: se ninguém desfizer, o id fica órfão no armazenamento.
- **Migração do armazenamento:** a versão 1 passa a 2 e ganha `categorias` com o conjunto inicial. Os gastos antigos ficam sem categoria, ou seja, em "Outros". Não tentamos adivinhar a categoria pela descrição dos dados reais.
- Nomes de categoria são únicos, sem diferenciar maiúsculas e acentos. Limite de 24 caracteres.

## Escolher a categoria ao registrar (opção em aberto: A1 ou A2)

O registro continua em Lançamentos. A categoria fica **opcional**: se a pessoa não tocar em nada, o gasto vai para "Outros". Nas duas opções vale também esta ajuda:

- **Sugestão pela descrição:** ao digitar uma descrição que já foi usada ("Ônibus"), a categoria do último gasto com essa descrição vem pré-selecionada.
- Isso só acontece enquanto a pessoa não tocou em nenhuma categoria. Depois que ela escolhe, a escolha dela vale.

As opções A1 (fileira de categorias visível no formulário) e A2 (campo que abre uma folha com as categorias) estão desenhadas no plano.

## "Onde mais gastei" (opção em aberto: B1 ou B2)

- **Período:** o mês corrente, até hoje.
- **O que conta:** gastos variáveis, sem os pagamentos de contas fixas, agrupados por categoria e somados.
- **Ordem:** do maior para o menor; empate por nome.
- **Sem gastos no mês:** "Ainda não tem gasto este mês. Quando tiver, aparece aqui onde o dinheiro mais foi."
- **Estilo:** sem Bricolage em tamanho de display e sem barras horizontais, que ecoariam a régua e confundiriam as duas leituras. Valores em Figtree semibold, com o mesmo peso das listas de hoje.
- **Posição no celular:** depois de "Registrar gasto". **No desktop:** na coluna da direita, como primeira seção, acima de "Ainda vence este mês". A pergunta muda a decisão de hoje, e as contas são consulta.

As opções B1 (lista curta das três maiores) e B2 (uma frase) estão desenhadas no plano.

## Gerenciar categorias

Em Ajustes, uma seção "Categorias" entre "Contas fixas" e "Seus dados (CSV)". No desktop ela fica na coluna da direita, acima do CSV.

- **Lista:** cada linha mostra o ícone com o fundo do tom, o nome, quantos gastos tem e o botão "Editar".
- **"Nova categoria"** abre o mesmo formulário que "Editar", dentro da própria seção. Ele tem três campos:
  - nome;
  - ícone: uma grade de cerca de 20 ícones da Lucide, cada um com nome acessível;
  - tom: 5 opções, cada uma com o nome escrito.
- **No formulário de edição:** "Salvar", "Cancelar" e "Excluir categoria". "Excluir" não aparece em "Outros".
- Todas as áreas de toque têm pelo menos 44px. O formulário ganha validação inline para nome vazio, repetido ou longo demais.

## CSV

- Exportação: `data;tipo;descricao;valor;categoria`. `categoria` é o nome; fica vazia em entradas.
- Importação:
  - **Cabeçalho da v1** (4 colunas): todos os gastos entram em "Outros".
  - **Cabeçalho da v2:** o nome é comparado sem diferenciar maiúsculas e acentos. **Um nome que não existe cria a categoria**, com o ícone `Tag` e o tom ardósia. Assim, exportar num aparelho e importar em outro preserva as categorias da pessoa.
  - **Categoria vazia:** o gasto vai para "Outros".
- A chave de duplicata continua sendo `data|tipo|valor|descrição`; a categoria não entra nela.

## Demo

O demo usa o conjunto inicial. Cada gasto do demo ganha a categoria de verdade, pela tabela de exemplos acima; a barbearia fica em Compras. O "Onde mais gastei" do demo mostra Comida, Mercado e Transporte no topo, que é plausível para a persona.

## Fica a critério de quem implementa

- A lista exata dos cerca de 20 ícones do seletor (curados da Lucide, sem emoji).
- Os nomes acessíveis dos ícones.
- A animação de seleção, até 150ms e respeitando `prefers-reduced-motion`.

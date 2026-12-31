# Dados: onde ficam, cópia de segurança e CSV

[← Voltar ao README](../README.md)

## Onde os dados ficam

No `localStorage` do navegador, sem servidor. Se não der para salvar, um aviso fica no topo até salvar. Com o app aberto em duas abas, o que você registra em uma aparece na outra, e os lançamentos das duas ficam.

## Como os dados entram e saem

- **Dados de exemplo**: na primeira tela, "Ver com dados de exemplo" abre o app com um mês realista (no limite, ~95% de cobertura). Uma faixa no topo avisa. Ao sair do exemplo, quem lançou ou mudou algo escolhe entre levar o que é seu e começar do zero.
- **Lançamento manual**: saldo, gastos, entradas e contas fixas. O saldo pode ser zero ou negativo (com o sinal ou a caixa "Estou no negativo"); os outros valores são sempre maiores que zero.
- **Cópia de segurança** (Ajustes): um arquivo `grana-copia-AAAA-MM-DD.json` com tudo (saldo, contas, metas, lançamentos, categorias e orçamentos), para trocar de aparelho ou recuperar os dados. Antes de restaurar, o app confere o arquivo inteiro e mostra o que há nele ao lado do que há no aparelho; restaurar substitui tudo, sem juntar, e dá para desfazer. O arquivo mostra seus gastos: guarde num lugar seguro.
- **CSV** (Ajustes › Planilha): só os lançamentos, para abrir numa planilha ou trazer um histórico. Não é uma cópia de segurança.
  - Formato: cabeçalho `data;tipo;descricao;valor;categoria` (a coluna `categoria` é opcional: arquivos antigos sem ela entram com os gastos em "Outros"); separador `;` (na importação, `,` também vale); datas `AAAA-MM-DD` ou `DD/MM/AAAA`; tipo `gasto` ou `entrada`; valor `1234,56` (aceita `1.234,56`). A exportação sai em UTF-8 com BOM, para abrir certo no Excel, e com o nome `grana-AAAA-MM-DD.csv`.
  - Antes de gravar, a importação mostra quantas linhas estão prontas, quais têm erro (com o número da linha) e quantas já existem (mesma data, tipo, valor e descrição; duas compras iguais no mesmo dia continuam sendo duas). Arquivos acima de 2 MB são recusados; arquivos salvos pelo Excel em Windows-1252 também são lidos.
  - Importar nunca mexe no saldo, nem com datas futuras: o que vem do arquivo entra como histórico (alimenta o ritmo), porque o saldo que você informou já reflete esses gastos e entradas. Se o saldo mudou, atualize em Ajustes.
  - Categoria pelo nome, sem diferenciar maiúsculas e acentos (`saude` casa com Saúde). Um nome que não existe cria a categoria; no máximo 20 por importação, e o resto entra em "Outros". A revisão mostra as categorias novas antes de gravar.
  - Saldo, contas fixas, orçamentos e metas não vão no CSV: vão na cópia de segurança. O dinheiro guardado para uma meta sai como gasto comum, sem categoria, como o pagamento de conta fixa.
  - Ao exportar, os pagamentos de contas fixas saem como **gastos comuns**: o CSV não guarda o vínculo com a conta fixa. Ao reimportar, não marcam a conta como paga no mês e passam a entrar no ritmo de gastos (como qualquer gasto variável).

# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Delegado: PWA mobile-first em Next.js (App Router) + TypeScript, com os tokens do DESIGN.md expostos como CSS custom properties (Tailwind v4 lendo essas variáveis). Escolha feita porque o uso é rápido, no celular e várias vezes por semana: uma PWA instalável cobre iOS e Android com um único código, sem passar por loja. O dono do produto pode trocar a stack; o DESIGN.md não depende dela.

## Users

**Principal: jovem de 18 a 28 anos com renda baixa e/ou irregular** (estágio, primeiro emprego, bicos, freela, mesada que acabou de virar salário). Sente uma ansiedade leve com dinheiro: evita abrir o app do banco, não sabe direito se "dá" para gastar e não quer planilha nem curso de finanças. Abre o grana.app várias vezes por semana, antes de uma compra ou no fim do dia, com uma pergunta só: "quanto posso gastar hoje sem me apertar até o fim do mês?".

**Secundário:** adulto mais organizado, com salário fixo, que quer a mesma resposta rápida. Ele é atendido pelo mesmo fluxo, mas não orienta decisões de produto, tom ou design.

## Product Purpose

Transformar o saldo em uma resposta diária e acionável, em vez de um extrato. Dá certo quando a pessoa bate o olho, sabe quanto pode gastar hoje e se o dinheiro dura até o fim do mês, e sai do app mais tranquila do que entrou.

## Positioning

O grana.app não começa por categorias nem gráficos de gasto. Ele começa pelo tempo: quanto dinheiro sobra **por dia** e quantos dias de **fôlego** isso compra até o fim do mês.

A segunda pergunta, só depois dessa, é **onde mais foi o dinheiro este mês?**. Ela aparece no Início abaixo do número, da régua e do "Registrar gasto", sem competir com eles.

## Capabilities and Constraints

Recursos centrais (os dois são o produto e aparecem antes de todo o resto). O horizonte de tudo é o **fim do mês corrente**; na v1 não existe "próximo recebimento".

- **R$ por dia** (cota do dia): `disponível = saldo − contas fixas a pagar (as do mês e as atrasadas) − gastos agendados para este mês − metas de economia ainda não guardadas nem puladas no mês`; `cota do dia = (disponível + gastos variáveis de hoje) ÷ dias restantes do mês (contando hoje)`, como se o dia começasse agora. O número principal do app é **quanto ainda dá para gastar hoje** = `cota do dia − gastos variáveis de hoje`. Um gasto de hoje sai inteiro da cota de hoje, e a partir de amanhã é diluído no resto do mês. Passou da cota: o app mostra quanto passou. Os gastos variáveis com data de hoje contam como "de hoje", menos os agendados num dia anterior, que já estavam reservados. Os registrados antes de atualizar o saldo já estão fora do valor informado, e somá-los de volta dá o dinheiro do começo do dia.
- **Contas fixas mês a mês**: cada conta gera uma pendência por mês, do mês em que foi criada até o atual, enquanto aquele mês não for pago. A virada do mês não apaga uma conta: em 01/01, o aluguel de dezembro não pago e o de janeiro saem os dois do disponível. Pagar quita o mês da linha tocada, não o mês do calendário, com a data de hoje. Um atraso de mês anterior tem duas saídas: "Marcar como paga" (o dinheiro sai do saldo agora) e "Já tinha saído do saldo" (quita sem descontar de novo). As duas têm Desfazer. Vencimento no dia 31 vale o último dia do mês mais curto. Editar a conta (descrição, valor ou dia, em Ajustes) vale para todo mês ainda não pago, inclusive atrasos; os pagamentos registrados ficam como estão. Excluir a conta tira também os atrasos dela.
- **Saldo**: pode ser zero ou negativo, e só ele: gastos, entradas, contas, metas e orçamentos exigem valor maior que zero. O negativo vem do sinal digitado ou da caixa "Estou no negativo", porque o teclado decimal do iPhone não tem o sinal de menos; os dois juntos continuam sendo um negativo só.
- **Lançamento com data futura**: o saldo só conta um lançamento quando a data dele chega.
  - Gasto agendado para este mês fica **reservado**: sai do disponível na hora, mas do saldo só no dia. Nesse dia, não conta como "gasto de hoje", para o app não dizer que a pessoa passou da cota por algo que já estava planejado. O que vale é quando a pessoa escolheu a data: um gasto de ontem corrigido hoje para a data de hoje é gasto de hoje. Gasto de um mês seguinte ainda não conta. Entrada futura só conta no dia.
  - Informar um saldo novo já inclui o que foi registrado antes dele com data até aquele dia; o que tem data posterior continua agendado.
  - Ao registrar e ao editar, a data precisa existir e ter ano de 2000 a 2100; fora disso, o campo mostra "Confira o ano da data" e nada é salvo. A regra também está no store. Um lançamento salvo antes dela com data inválida continua como está até a pessoa corrigir. O CSV não mudou.
  - CSV importado, "Já paguei este mês", meta já guardada e "Já tinha saído do saldo" nunca mexem no saldo, em nenhuma data (marca `foraDoSaldo`).
  - A regra fica num lugar só (`src/lib/folego/saldo.ts`), usado pelo saldo, pelos reservados e pelo gráfico do mês.
- **Régua de fôlego**: linha do tempo de hoje até o fim do mês que mostra até onde o dinheiro chega no ritmo de gasto atual.
  - **Ritmo diário** = gastos variáveis dos últimos 30 dias ÷ dias com dados (desde o saldo informado ou o lançamento mais antigo, contando hoje, no máximo 30). Quem começou há 3 dias tem o ritmo dividido por 3, não por 30, para não parecer folgado sem estar. Com até 7 dias de dados, o app avisa que é uma estimativa ("Estimativa com N dias de dados"). Janela (30) e limite da estimativa (7) são configuráveis.
  - **Dias que o saldo cobre** = `disponível ÷ ritmo diário` (o disponível já desconta contas fixas e metas pendentes).
  - **Cobertura** = dias que o saldo cobre ÷ dias restantes do mês.
  - Estados, com limiares em constantes configuráveis e cobertos por testes:
    - **Folgado**: cobertura ≥ 110%.
    - **No limite**: 90% ≤ cobertura < 110%.
    - **Apertado**: cobertura < 90%.

Layout responsivo (Fase 2): o celular (390px) é a referência. Abaixo de 1024px a navegação é uma pílula flutuante embaixo, e uma linha no topo traz a marca e os botões de tema; a partir de 1024px, tudo fica num cabeçalho. Em 1024px ou mais, o Início vira uma grade de blocos (à esquerda, o cartão principal; à direita, o que ainda vence e onde mais foi este mês; embaixo, na largura toda, o mês dia a dia e os últimos lançamentos). A ordem é a mesma no celular: o que ainda vence vem logo depois do número, porque é o que falta sair dele. Lançamentos usa a mesma grade, com o formulário à esquerda e o histórico por dia à direita, e Ajustes usa duas colunas iguais: à esquerda, saldo, contas fixas e metas; à direita, categorias, CSV e tema. Navegação e breakpoints são em `rem`, então tudo acompanha o zoom e o tamanho de fonte do navegador até 200%.

Categorias (Fase 3): todo gasto tem uma categoria com nome, ícone e cor. O conjunto inicial é pensado para a persona: Comida, Mercado, Transporte, Lazer, Saúde, Estudos, Compras e Outros. Não há "Assinaturas", porque assinaturas são contas fixas e já saem do cálculo. A pessoa cria, edita e exclui categorias em Ajustes. "Outros" não pode ser excluída: ela recebe todo gasto sem categoria, e excluir uma categoria só faz os gastos dela contarem como "Outros", com Desfazer. Pagamento de conta fixa não tem categoria: aparece como "Conta fixa". Ao registrar, a categoria é opcional, fica numa fileira visível e é sugerida pela descrição. No Início, "Onde mais foi este mês" mostra as três maiores categorias do mês (sem contas fixas), com uma barra: quem tem orçamento vê quanto dele já usou (no máximo 100%), e quem não tem vê a comparação com a maior categoria. Abaixo, "Seu mês, dia a dia" mostra o saldo e os gastos de cada dia e a previsão até o fim do mês, com os mesmos números da régua. Categoria é sempre ícone + nome, nunca só cor.

Orçamentos por categoria (Fase 4): opcionais, um valor por mês numa categoria. O progresso compara o gasto com **quanto do mês já passou** (contando hoje): "Indo rápido" quando já foi 50% ou mais do orçamento e o gasto está 15 pontos ou mais à frente do mês; "Passou do orçamento" quando passa do valor. O orçamento **não muda o R$ por dia nem a régua**: é intenção, não dinheiro separado. Se o que sobra no orçamento é mais do que o dinheiro do mês, a frase diz isso, para nunca soar como permissão. Aparece dentro do que já existe: no Início, a linha da categoria em "Onde mais foi este mês" troca a porcentagem pela frase do orçamento, e a barra passa a mostrar quanto dele foi usado; no histórico filtrado da categoria, um cartão com barra, traço de hoje e frase, onde se define, muda e tira o orçamento; em Ajustes › Categorias, o campo "Orçamento por mês (opcional)". Quem não usa não vê nada novo. O orçamento não vai no CSV (issue #14; vai na cópia de segurança).

Metas de economia (Fase 5): a contribuição mensal funciona como uma conta fixa sem dia ("Guardar para Viagem: R$ 100,00 por mês") e **sai antes da divisão do R$ por dia** enquanto está pendente no mês. "Marcar como guardado" registra um gasto ligado à meta, fora do ritmo, das categorias e dos orçamentos; guardar não muda o número do dia, porque o saldo e o pendente caem juntos. Para renda irregular, "Pular este mês" tira a contribuição do mês (com Desfazer) e ela volta no mês seguinte. O valor-alvo é opcional e mostra quanto já foi guardado, somando todos os meses. As metas ficam em Ajustes › Metas de economia; no Início, só para quem tem meta, a meta pendente aparece em "Ainda vence este mês". No histórico, o guardado aparece como "Meta". No CSV, sai como gasto comum, sem o vínculo com a meta (issue #14; vai na cópia de segurança).

Registro rápido: "Registrar gasto", no Início, abre Lançamentos com o foco no Valor; basta digitar e tocar em "Salvar". O aviso de salvo já traz o novo número do dia, decidido pela mesma regra do Início (`src/lib/folego/leitura.ts`).

Editar lançamento: tocar numa linha do histórico abre o formulário no lugar dela, para mudar tipo, valor, descrição, categoria e data sem apagar. Se o lançamento mexe no saldo, quem decide é a mesma regra de sempre, com a data nova. Pagamento de conta fixa e valor guardado para meta só mudam de valor e data, e continuam ligados à conta e à meta: o pagamento segue quitando o mesmo mês, e o guardado não sai do mês em que conta. A data do pagamento vai até o último dia do mês atual, seja qual for o mês da conta: ela já está marcada como paga, e uma data no mês que vem devolveria o dinheiro ao número deste mês. Datas passadas continuam valendo, e gasto comum pode ir para o mês que vem.

Entrada de dados na v1: **lançamento manual** (gastos, entradas, contas fixas e saldo), **cópia de segurança** (baixar e restaurar tudo) e **importação e exportação de CSV** (só os lançamentos). Os dados ficam no aparelho do usuário. Open Finance é só uma ideia futura e não faz parte da v1.

Guardar os dados: tudo fica no navegador, na chave `grana:v1`. Se gravar falhar (espaço cheio ou acesso bloqueado durante o uso), o que a pessoa fez continua na tela, e um aviso fica nas três telas até uma gravação dar certo; enquanto isso, nenhuma mensagem diz que salvou.

Duas abas abertas: quando uma grava, as outras leem (na hora, ao voltar para a aba e antes de qualquer mudança), sem regravar o que leram. Lançamentos feitos em abas diferentes ficam todos. O que está digitado num formulário não se perde; se o item em edição foi removido na outra aba, o formulário fecha com um aviso. Se esta aba tem mudanças que não conseguiu salvar e a outra grava, nada é trocado sozinho: a pessoa escolhe com quais ficar. Dois ajustes no mesmo item, em abas diferentes: vale o último.

Cópia de segurança: em Ajustes, "Baixar cópia" gera `grana-copia-AAAA-MM-DD.json` com saldo, contas, metas, lançamentos, categorias e orçamentos, com todos os campos e vínculos; o exemplo e o tema ficam fora. Antes de entregar o arquivo, o app o confere com a mesma validação de restaurar. Se ela recusar, o arquivo sai mesmo assim, mas a mensagem diz que ele não poderá ser restaurado e por quê; se for a data de um lançamento, diz qual é, para a pessoa corrigir. Vale em Ajustes e no aviso de falha ao salvar. "Restaurar cópia" confere o arquivo inteiro (`src/lib/dados/copia.ts`), mostra a data e o que há na cópia ao lado do que há no aparelho e só troca depois da confirmação: substitui tudo, sem juntar, e encerra o exemplo. Dá para desfazer enquanto nada mudar, nem em outra aba. Um problema no arquivo recusa tudo, com o motivo; cópias de versões antigas passam pela mesma migração dos dados gravados. O CSV tem outro papel: planilha e histórico. Se os dados gravados ficarem ilegíveis, a mesma restauração está na tela que avisa, junto de "Baixar os dados com problema", que guarda o conteúdo bruto antes de apagar.

Tema: sem escolha, o app segue o tema claro ou escuro do aparelho. A pessoa pode fixar um dos dois pelos botões de sol e lua no topo de qualquer tela do app, e em Ajustes › Tema também pode voltar a "Igual ao aparelho". A escolha vale em todas as páginas, fica só neste navegador e não faz parte dos dados: apagar, importar ou restaurar dados não a muda.

Terminologia oficial: "R$ por dia", "régua de fôlego", "cobertura", "folgado", "no limite", "apertado". O app é em português do Brasil, com valores em BRL (`R$ 1.234,56`).

CSV: formato do grana.app com `data;tipo;descricao;valor` e, desde a Fase 3, a coluna opcional `categoria` (arquivos antigos sem ela continuam importando; cada importação cria no máximo 20 categorias novas).

Ainda não decidido: compatibilidade do CSV com extratos de bancos, o comportamento quando há pouco histórico de gastos, sincronização entre aparelhos e contas compartilhadas.

## Brand Commitments

- Nome: grana.app.
- Direção visual escolhida pelo dono do produto: **B, "Fôlego"**. A paleta é a "Fôlego Elétrico": violeta só para marca e ação; menta, âmbar e coral para os estados, e coral substitui o vermelho em qualquer alerta. Os títulos e o número principal usam Bricolage Grotesque; o resto usa Figtree. A intenção declarada é ter personalidade e não parecer um app genérico de meditação.

## Evidence on Hand

O projeto tem capturas reais do app, com os dados de exemplo, mas ainda não tem depoimentos, métricas, logotipo nem dados de pessoas reais. A marca é o nome "grana" escrito; o ícone é o "g" dele. Trabalhos futuros não podem inventar nada disso.

## Product Principles

1. **Uma resposta antes de um relatório.** A primeira tela responde "quanto posso gastar hoje"; o detalhe vem depois, se o usuário pedir.
2. **Tempo é a unidade.** Dias de fôlego e R$ por dia orientam o produto, não as categorias de gasto.
3. **Alerta sem pânico.** Para quem já tem ansiedade com dinheiro, "apertado" é uma informação para agir, não uma bronca: o tom é calmo, sem culpa, e sempre vem com um próximo passo.
4. **Simples para quem tem pouco e irregular.** Nada exige salário fixo, conta em banco específico ou disciplina de planilha: dá para usar só com lançamentos manuais.
5. **Os dados são da pessoa.** Ficam no aparelho e saem quando ela quiser: tudo, na cópia de segurança; os lançamentos, também em CSV.

## Accessibility & Inclusion

- WCAG 2.2 AA: texto ≥ 4,5:1, texto grande e elementos gráficos (régua, ícones) ≥ 3:1, nos temas claro e escuro.
- Estado financeiro nunca depende só da cor: cada estado da régua tem ícone, rótulo em texto e, no caso de "apertado", também um padrão hachurado.
- Os valores são lidos por leitor de tela de forma completa ("cento e vinte reais e cinquenta centavos por dia"), e `prefers-reduced-motion` é respeitado.

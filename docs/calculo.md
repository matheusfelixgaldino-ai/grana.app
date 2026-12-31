# Como o grana.app faz a conta

[← Voltar ao README](../README.md)

O app responde a duas perguntas: quanto dá para gastar hoje e até que dia o dinheiro chega. Aqui estão as fórmulas e as regras dos casos difíceis.

## R$ por dia

É o número principal do app, o primeiro que você vê ao abrir.

```
disponível            = saldo − contas fixas a pagar (do mês e atrasadas) − gastos agendados para este mês
                        − metas ainda não guardadas nem puladas no mês
cota do dia           = (disponível + gastos de hoje) ÷ dias restantes do mês
ainda dá para gastar  = cota do dia − gastos de hoje
```

> Você pode gastar hoje
> **R$ 87,40** /dia

Um gasto de hoje sai inteiro da cota de hoje (gastou R$ 50 de uma cota de R$ 86,96? Ainda dá para gastar R$ 36,96), e a partir de amanhã é diluído no resto do mês. Se passar da cota, o app mostra quanto passou. Se as contas do mês passarem do saldo, o número passa a mostrar quanto falta para fechar o mês ("Faltam R$ 100,00 para fechar o mês"), e assim o aviso não depende só da cor.

**Conta não paga não some na virada do mês.** Cada conta fixa vale uma vez por mês, desde o mês em que foi criada, até ser paga. Com R$ 1.000,00 e um aluguel de R$ 600,00 que venceu em 30/12 sem ser pago, em 01/01 há dois aluguéis a pagar, e o app diz que faltam R$ 200,00. Pagar quita o mês da linha tocada. Se o dinheiro já não estava no saldo, "Já tinha saído do saldo" quita sem descontar de novo.

**Data futura só mexe no saldo no dia.** Com R$ 1.000,00 em 10/12 e um gasto de R$ 300,00 marcado para 20/12, o saldo continua R$ 1.000,00, mas os R$ 300,00 já ficam reservados: o app mostra R$ 31,81 por dia, e não R$ 45,45. No dia 20 o valor sai do saldo sem contar como gasto de hoje. Uma entrada futura só conta quando chega.

## Régua de fôlego

É uma linha do tempo que vai de **hoje** até o **fim do mês** e mostra até onde o seu dinheiro chega no ritmo de gasto atual.

```
ritmo diário           = gastos variáveis dos últimos 30 dias ÷ dias com dados (até 30)
dias que o saldo cobre = disponível ÷ ritmo diário
cobertura              = dias que o saldo cobre ÷ dias restantes do mês
```

```
hoje                                            31/12
●━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━│━━▶  Folgado    +6 dias de sobra
●━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━│     No limite  chega no fim do mês, sem sobra
●━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╱╱╱╱╱╱╱╱╱│     Apertado   faltam 4 dias
```

| Estado | Cobertura | O que significa | Como aparece |
|---|---|---|---|
| **Folgado** | ≥ 110% | No ritmo atual, o dinheiro passa do fim do mês | Ícone de vento + "Folgado" + menta |
| **No limite** | 90% a 110% | O dinheiro chega ao fim do mês, mas com pouca ou nenhuma sobra | Ícone de medidor + "No limite" + âmbar |
| **Apertado** | < 90% | O dinheiro acaba antes do fim do mês | Ícone de alerta + "Apertado" + coral + trecho hachurado |

Os dias com dados contam desde o saldo informado ou o lançamento mais antigo: quem começou há 3 dias tem o ritmo dividido por 3, e o app avisa que é uma estimativa até completar mais de 7 dias.

Os limiares (110% e 90%) e a janela de 30 dias ficam em constantes configuráveis, cobertas por testes.

Nenhum estado depende só da cor: cada um tem ícone, rótulo em texto e, no apertado, um padrão hachurado no trecho descoberto. Para leitores de tela, a régua é um `meter` com descrição em frase ("Seu dinheiro cobre 22 de 26 dias. Apertado: faltam 4 dias."). Todo "apertado" vem com um próximo passo, como "Ver onde ajustar".

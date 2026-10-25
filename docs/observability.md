# Observabilidade da Geeknizado API

Este documento descreve o padrão de logs da API, as métricas utilizadas pelo Better Stack e o comportamento dos alertas operacionais e de negócio.

## Visão geral

```text
API
 ├─ Better Stack Telemetry: logs, métricas agregadas e incidentes
 └─ Sentry: erros, stack traces, breadcrumbs e contexto técnico

Better Stack
 └─ Canais de notificação configurados na própria conta do Better Stack
```

O Better Stack é a camada de atenção operacional. O Sentry continua sendo a camada de investigação técnica. Um alerta deve responder se existe algo que exige ação; o Sentry deve ajudar a descobrir a causa.

## Envio dos logs

A aplicação usa `BetterStackLogger`, baseado no `ConsoleLogger` do NestJS e no `@logtail/node`.

Quando as variáveis abaixo estão configuradas, o log é enviado ao Better Stack e continua sendo exibido no console da aplicação:

```env
BETTER_STACK_SOURCE_TOKEN=...
BETTER_STACK_INGESTING_HOST=https://...
```

Características atuais do transporte:

| Configuração | Valor | Objetivo |
| --- | ---: | --- |
| Envio em lote | 2 segundos | Reduzir chamadas individuais |
| Tentativas de envio | 3 | Tolerar falhas transitórias |
| Falha do transporte | Ignorada | Não interromper a API por indisponibilidade do Better Stack |
| Captura automática de stack no Logtail | Desabilitada | Evitar duplicação e volume desnecessário |
| Saída local | Mantida | Facilitar diagnóstico durante desenvolvimento |

O envio é assíncrono. Portanto, um problema no Better Stack não deve aumentar a latência nem derrubar uma requisição da loja.

## Níveis de log

Os níveis usados pela aplicação são:

| Nível | Uso |
| --- | --- |
| `debug` | Diagnóstico temporário e detalhado |
| `info` | Operações concluídas e eventos normais |
| `warn` | Situação anormal que ainda foi tratada |
| `error` | Falha que exige investigação ou pode afetar o usuário |

Regra prática: não usar `error` para eventos normais de negócio e não usar `info` para esconder uma falha que precisa gerar incidente.

## Formato dos eventos

Eventos estruturados devem incluir uma `category` estável. A categoria é usada pelos gráficos e alertas; o texto de `message` é destinado à leitura humana.

Exemplo:

```json
{
  "level": "error",
  "category": "payment.mercadopago.request.failed",
  "message": "Mercado Pago request failed",
  "orderId": "uuid-do-pedido",
  "error": "Mercado Pago is unavailable",
  "service": "geeknizado-api",
  "environment": "production",
  "transactionId": "id-da-requisicao"
}
```

Campos recomendados:

| Campo | Obrigatório | Descrição |
| --- | --- | --- |
| `level` | Sim | Nível do evento |
| `category` | Sim para eventos monitorados | Nome estável usado pelos alertas |
| `message` | Sim | Descrição legível |
| `transactionId` | Quando houver requisição | Correlação com a resposta da API e o Sentry |
| `orderId` ou `orderNumber` | Quando houver pedido | Correlação operacional do pedido |
| `status` ou `statusCode` | Quando houver integração HTTP | Resultado do provedor |
| `error` | Em falhas | Mensagem resumida da causa |

Não registrar:

- token de acesso;
- segredo de webhook;
- CPF, CNPJ, cartão ou CVV;
- corpo completo de respostas de provedores;
- endereço completo ou dados pessoais sem necessidade operacional.

IDs técnicos de pedido, pagamento e transação podem ser registrados para correlação, desde que não contenham dados sensíveis.

## Categorias atuais

### HTTP

| Categoria | Quando é emitida |
| --- | --- |
| `http.request.success` | Requisição concluída com sucesso |
| `http.request.error.4xx` | Requisição terminou com erro 4xx |
| `http.request.error.5xx` | Requisição terminou com erro 5xx |

### Pedidos

| Categoria | Quando é emitida |
| --- | --- |
| `order.creation.succeeded` | Pedido e pagamento local foram associados com sucesso |
| `order.creation.payment.failed` | A criação do pagamento durante o checkout falhou |

### Mercado Pago

| Categoria | Quando é emitida |
| --- | --- |
| `payment.mercadopago.request.failed` | A chamada ao Mercado Pago falhou por indisponibilidade ou erro de transporte |
| `payment.mercadopago.request.rejected` | O Mercado Pago respondeu rejeitando a solicitação |

### Melhor Envio

| Categoria | Quando é emitida |
| --- | --- |
| `shipping.melhor_envio.quote.failed` | Falha ao obter cotação de frete |
| `shipping.melhor_envio.quote.succeeded` | Cotação obtida com sucesso |
| `shipping.melhor_envio.cart.failed` | Falha ao criar o envio no carrinho do Melhor Envio |
| `shipping.melhor_envio.cart.succeeded` | Item adicionado ao carrinho do Melhor Envio |
| `shipping.melhor_envio.shipment.failed` | Falha ao sincronizar um envio |

## Métricas no Better Stack

O Better Stack transforma os eventos estruturados em séries agregadas. Os alertas usam contagem de eventos por janela de tempo, e não um alerta para cada linha individual.

As séries monitoradas são:

```text
count(category = "http.request.error.5xx")
count(category = "order.creation.payment.failed")
count(category LIKE "payment.mercadopago.%failed")
count(category LIKE "shipping.melhor_envio.%failed")
count(category = "order.creation.succeeded")
```

O intervalo de agregação dos alertas é de 60 segundos. O Better Stack avalia uma nova janela a cada 60 segundos e exige que a condição permaneça ativa pelo período de confirmação antes de abrir um incidente.

## Alertas configurados

| Alerta | Condição | Confirmação | Recuperação | Severidade |
| --- | --- | ---: | ---: | --- |
| HTTP 5xx acima do normal | Mais de 5 eventos por janela de 60s | 120s | 300s | Crítica |
| Falhas na criação de pedido | Mais de 2 eventos por janela de 60s | 300s | 300s | Crítica |
| Falhas Mercado Pago | Mais de 3 eventos por janela de 60s | 300s | 300s | Crítica |
| Falhas Melhor Envio | Mais de 3 eventos por janela de 60s | 300s | 300s | Aviso |

### Por que usar confirmação?

Uma falha isolada pode ser causada por um cartão inválido, CEP incorreto ou indisponibilidade momentânea. O alerta só abre um incidente quando há repetição suficiente para sugerir impacto sistêmico.

Os limiares são uma configuração inicial. Depois de alguns dias de tráfego real, eles devem ser ajustados conforme o volume normal da loja:

- pouco tráfego: considerar alertas relativos ou uma janela maior;
- campanhas e picos de venda: aumentar o limite de volume, mantendo o alerta de taxa;
- incidente crítico: reduzir a confirmação quando cada falha já representar perda financeira direta.

## Monitor de disponibilidade

Existe também um monitor HTTP para:

```text
https://api.geeknizado.com.br/api/v1/health
```

Esse monitor verifica a disponibilidade externa da API. Ele cobre indisponibilidade total, enquanto os alertas de logs cobrem degradação parcial, como pagamentos falhando com a API ainda respondendo.

## Fluxo de investigação

1. O Better Stack abre o incidente quando o limite é atingido.
2. O incidente identifica a categoria afetada e a janela de ocorrência.
3. O `transactionId`, quando disponível, é usado para localizar a requisição.
4. O Sentry é consultado para stack trace, breadcrumbs, release e contexto técnico.
5. O incidente é reconhecido, acompanhado e resolvido no Better Stack.

## Retenção e tamanho operacional

No momento da configuração:

| Tipo | Retenção/configuração |
| --- | --- |
| Logs da fonte `Geeknizado API` | 3 dias |
| Métricas agregadas | Até 30 dias na fonte, conforme o plano do Better Stack |
| Sentry | Mantém os eventos conforme a retenção configurada no projeto Sentry |
| Monitor de saúde | Verificação a cada 60 segundos |
| Timeout do monitor | 10 segundos |

Como os logs têm retenção curta, o Sentry deve ser usado para investigação de erros antigos. Se for necessário auditoria operacional ou análise de longo prazo, a retenção de logs do Better Stack deverá ser aumentada.

## Dashboard

Dashboard atual:

[Geeknizado API — Alertas de negócio](https://telemetry.betterstack.com/team/t517256/dashboards/1164952)

Ele contém gráficos para HTTP 5xx, falhas de criação de pedido, Mercado Pago, Melhor Envio e volume de pedidos criados.

## Manutenção do padrão

Ao adicionar uma nova integração ou fluxo crítico:

1. criar uma `category` estável;
2. registrar sucesso e falha quando o sucesso for necessário para calcular a taxa;
3. incluir `transactionId` e o identificador técnico do recurso;
4. evitar dados sensíveis;
5. criar ou atualizar um gráfico no dashboard;
6. definir o limiar após observar o volume normal;
7. testar a consulta no Better Stack antes de ativar o alerta.

O texto de `message` pode mudar sem quebrar o monitoramento. A `category` não deve mudar sem atualizar simultaneamente os gráficos e alertas.

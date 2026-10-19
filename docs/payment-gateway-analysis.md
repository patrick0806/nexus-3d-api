# Análise de gateway de pagamento para o MVP

## Contexto atual

O checkout atual cria um pedido `PENDING_PAYMENT`, cria um registro de `payment` e usa um provider fake. A API já possui:

- `Idempotency-Key` obrigatório no checkout;
- snapshot dos itens, preços, endereço e frete;
- separação entre `order.status` e `payment.status`;
- transação para persistir o pedido antes de chamar o provider.

Esse desenho é adequado para receber um gateway real, mas o retorno da criação do pagamento não deve ser tratado como confirmação definitiva. Tanto o Asaas quanto o Mercado Pago trabalham com atualizações assíncronas e webhooks.

## Asaas

O Asaas oferece dois caminhos relevantes para este projeto:

1. Criar uma cobrança via API e devolver ao cliente a `invoiceUrl`.
2. Usar o Asaas Checkout, uma página hospedada que aceita Pix e cartão.

Para o MVP, o Checkout hospedado reduz a responsabilidade do front-end e evita que a API receba dados sensíveis de cartão. A criação do Checkout não confirma o pagamento; o resultado precisa ser acompanhado por Webhooks, especialmente `CHECKOUT_PAID`, `CHECKOUT_CANCELED` e `CHECKOUT_EXPIRED`.

O Asaas exige um cliente (`customer`) ou dados do cliente (`customerData`) e permite usar `externalReference` para relacionar a cobrança ao pedido local. Os Webhooks são enviados pelo menos uma vez, usam o identificador do evento e devem ser processados de forma idempotente. A origem deve ser validada pelo header `asaas-access-token` configurado para o Webhook.

## Mercado Pago

O Mercado Pago oferece Checkout Pro, Checkout Transparente e a API mais recente de Orders. Para o MVP, o Checkout Pro é operacionalmente parecido com o Checkout hospedado do Asaas: a API cria uma preferência, o cliente conclui o pagamento em uma página do Mercado Pago e o resultado chega por Webhook.

Os Webhooks de pagamento precisam validar o header `x-signature`, responder rapidamente com `200` ou `201` e buscar o recurso completo na API do Mercado Pago antes de atualizar o pedido local. A documentação também recomenda usar `X-Idempotency-Key` na criação de orders/pagamentos e não usar IPN como fluxo principal, pois IPN está sendo descontinuado.

## Comparação para este projeto

| Critério | Asaas | Mercado Pago |
|---|---|---|
| Checkout hospedado | Sim, Checkout Asaas | Sim, Checkout Pro |
| Pix e cartão | Sim | Sim |
| Integração inicial | Mais direta para cobrança brasileira | Mais opções, porém mais conceitos |
| Webhook | Token customizado no header | Assinatura HMAC em `x-signature` |
| Cliente persistente | `customer` e `customerData` | Dados e preferências conforme o produto escolhido |
| Associação ao pedido | `externalReference` | `external_reference`/referência do pagamento ou order |
| Complexidade inicial | Menor | Média |
| Melhor encaixe no MVP atual | Melhor opção | Boa alternativa se já houver conta/ecossistema MP |

## Recomendação para checkout transparente

Com a decisão de manter o comprador dentro da loja, a recomendação passa a ser o Mercado Pago, preferencialmente usando Checkout Bricks/Payment Brick no front-end e a Orders API ou Payments API no backend, conforme o fluxo escolhido.

O Mercado Pago oferece componentes próprios para cartão e Pix, tokeniza os dados no front-end e informa que os dados PCI trafegam por iframe diretamente para os servidores do provider. Também oferece uma variedade maior de meios de pagamento no checkout transparente. A referência atual recomenda a Orders API para novas integrações.

O Asaas continua sendo uma opção viável, principalmente se a prioridade for Pix e cartão com um fluxo brasileiro mais simples ou se já houver uma conta Asaas operacional. Porém, no processamento direto de cartão, a integração exige mais cuidado com HTTPS, `remoteIp`, 3D Secure, tokenização habilitada e dados do titular. Para usar a página hospedada do Asaas, parte da vantagem do checkout transparente é perdida.

Portanto:

- Mercado Pago: melhor escolha para este requisito de conversão e checkout dentro da loja.
- Asaas: alternativa válida se a equipe priorizar simplicidade de cobrança, já tiver relacionamento com o provider ou aceitar implementar mais responsabilidade no fluxo de cartão.

Essa escolha não considera taxas comerciais, que dependem da conta, volume, prazo de recebimento e negociação de cada provider.

## Ajustes necessários no checkout

Antes do provider real, eu faria estes ajustes:

### 1. Separar dados públicos do pagamento dos dados internos

O front-end deve usar o SDK/Brick do provider para tokenizar o cartão. A API não deve receber nem persistir número do cartão, CVV ou validade. O payload enviado ao backend deve conter somente token, método, parcelas e dados necessários do pagador.

Um contrato neutro poderia ser:

```json
{
  "payment": {
    "method": "CARD",
    "token": "provider-token",
    "paymentMethodId": "visa",
    "issuerId": 123,
    "installments": 1,
    "payer": {
      "email": "cliente@example.com",
      "document": "..."
    }
  }
}
```

Para Pix, o payload pode omitir `token` e informar apenas o método e os dados do pagador.

### 2. Provider deve retornar uma ação de pagamento

O retorno de `POST /orders/checkout` não deve pressupor pagamento aprovado. Ele deve retornar algo como:

```json
{
  "orderId": "...",
  "paymentStatus": "PENDING",
  "provider": "MERCADO_PAGO",
  "checkoutUrl": "https://...",
  "providerPaymentId": "pay_..."
}
```

### 3. Persistir referência externa

O registro `payments` já possui `providerPaymentId`. Deve receber também, quando a integração for implementada:

- `provider` com enum extensível (`ASAAS`, `MERCADO_PAGO`);
- referência externa do pedido, se o provider usar uma ordem separada;
- método de pagamento;
- data de expiração;
- payload mínimo de auditoria, sem dados sensíveis.

### 4. Criar endpoint de Webhook

Exemplos:

```text
POST /webhooks/asaas
POST /webhooks/mercado-pago
```

Esses endpoints devem ser públicos, validar a assinatura/token, persistir o evento antes de processá-lo e responder rapidamente. Uma tabela de eventos recebidos deve ter uma chave única pelo `provider + providerEventId`.

### 5. Separar confirmação de pagamento do status operacional

O Webhook deve atualizar `payment.status` e, quando aplicável, avançar o pedido para `PAID`. O status `COMPLETED` deve continuar sendo uma transição operacional posterior, não consequência direta da criação da cobrança.

### 6. Propagar idempotência ao provider

A chave recebida no checkout protege a API, mas a chamada ao gateway também precisa de uma chave estável. Em caso de timeout depois que o gateway criou a cobrança, a mesma tentativa deve conseguir recuperar a cobrança em vez de criar outra.

### 7. Tratar falhas ambíguas

Se o provider confirmar a criação, mas a atualização local falhar, o pedido deve permanecer reconciliável por Webhook ou rotina de consulta. Não se deve simplesmente criar um novo pagamento em toda nova tentativa.

## Fontes oficiais

- [Asaas Checkout](https://docs.asaas.com/docs/checkout-asaas)
- [Asaas: cobrança direta com cartão](https://docs.asaas.com/reference/criar-cobranca-com-cartao-de-credito)
- [Criar Checkout no Asaas](https://docs.asaas.com/reference/criar-novo-checkout)
- [Webhooks de cobrança do Asaas](https://docs.asaas.com/docs/webhook-para-cobrancas)
- [Receber Webhooks do Asaas](https://docs.asaas.com/docs/receba-eventos-do-asaas-no-seu-endpoint-de-webhook)
- [Mercado Pago: visão geral do Checkout Transparente](https://www.mercadopago.com.br/developers/pt/reference/online-payments/checkout-api/overview)
- [Mercado Pago: tipos de integração e PCI](https://www.mercadopago.com.br/developers/pt/docs/checkout-api-payments/types-of-integration)
- [Mercado Pago: cartões no Checkout Transparente](https://www.mercadopago.com.br/developers/pt/docs/checkout-api-orders/payment-integration/websites/cards)
- [Mercado Pago: Payment Brick](https://www.mercadopago.com.br/developers/pt/docs/checkout-bricks/payment-brick/introduction)
- [Webhooks do Mercado Pago](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-preferences/payment-notifications)
- [Referência da API do Mercado Pago](https://www.mercadopago.com.br/developers/pt/reference)

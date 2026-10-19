# Mercado Pago: backend do Checkout Transparente

Este documento descreve a configuração planejada para o backend aceitar pagamentos via Mercado Pago sem redirecionar o comprador para uma página externa.

## 1. Fluxo final

```text
Front-end renderiza Payment Brick/Card Brick/Pix
        ↓
Front-end tokeniza cartão ou coleta dados não sensíveis do Pix/boleto
        ↓
POST /orders/checkout com Idempotency-Key
        ↓
API valida usuário, itens, endereço, frete e total
        ↓
API cria pedido PENDING_PAYMENT
        ↓
API cria pagamento/order no Mercado Pago
        ↓
API salva providerPaymentId e retorna a ação de pagamento
        ↓
Mercado Pago envia webhook
        ↓
API valida webhook, consulta o recurso e atualiza payment/order
```

A resposta síncrona da criação não deve ser considerada confirmação definitiva. O estado final deve vir do webhook ou de uma consulta de reconciliação.

## 2. Produto recomendado no front-end

Para o MVP, usar o Payment Brick do Mercado Pago é a opção mais simples. Ele oferece cartão, Pix, boleto, conta Mercado Pago e outras modalidades em um componente customizável. Para uma interface completamente própria, usar Card Payment Brick ou os Core Methods.

O frontend deve usar apenas a chave pública. O Access Token fica exclusivamente no backend.

Fontes:

- [Payment Brick](https://www.mercadopago.com.br/developers/pt/docs/checkout-bricks/payment-brick/introduction)
- [Tipos de integração](https://www.mercadopago.com.br/developers/pt/docs/checkout-api-payments/types-of-integration)
- [Cartões no Checkout Transparente](https://www.mercadopago.com.br/developers/pt/docs/checkout-api-orders/payment-integration/websites/cards)

## 3. Configuração da aplicação

No painel do Mercado Pago:

1. Criar uma aplicação para a loja.
2. Ativar credenciais de teste.
3. Configurar contas de teste de comprador e vendedor.
4. Obter `PUBLIC_KEY` para o frontend.
5. Obter `ACCESS_TOKEN` para o backend.
6. Configurar Webhooks para pagamentos/orders.
7. Cadastrar a URL HTTPS de produção.
8. Manter uma URL de teste separada.

Variáveis sugeridas:

```env
MERCADO_PAGO_ACCESS_TOKEN=...
MERCADO_PAGO_PUBLIC_KEY=...
MERCADO_PAGO_WEBHOOK_SECRET=...
MERCADO_PAGO_BASE_URL=https://api.mercadopago.com
```

Nunca envie `MERCADO_PAGO_ACCESS_TOKEN` ao navegador.

## 4. Contrato do checkout da loja

O checkout da loja deve permanecer independente do provider. O payload atual deve aceitar algo equivalente a:

```json
{
  "items": [
    { "variantId": "uuid", "quantity": 2 }
  ],
  "shippingMethod": "STANDARD",
  "shippingAddress": {
    "recipientName": "Cliente",
    "zipCode": "01001-000",
    "street": "Rua A",
    "number": "10",
    "neighborhood": "Centro",
    "city": "São Paulo",
    "state": "SP"
  },
  "payment": {
    "method": "CARD",
    "token": "token-gerado-pelo-sdk",
    "paymentMethodId": "visa",
    "issuerId": 123,
    "installments": 1,
    "payerEmail": "cliente@example.com",
    "payerDocument": "12345678909"
  }
}
```

Para Pix:

```json
{
  "payment": {
    "method": "PIX",
    "installments": 1,
    "payerEmail": "cliente@example.com",
    "payerDocument": "12345678909"
  }
}
```

Para boleto, o contrato deve ser expandido com `BOLETO` quando essa modalidade for habilitada no backend. O boleto não é uma aprovação síncrona; o pedido permanece pendente até a confirmação.

O backend nunca deve receber ou salvar número do cartão, CVV ou data de validade. O token é somente encaminhado ao provider e não deve entrar em logs nem no banco.

## 5. Idempotência

O cliente deve gerar uma chave por tentativa de pagamento e reutilizá-la em retries:

```http
Idempotency-Key: 2b4d2f1d-...
```

A API já exige essa chave no checkout. O backend deve:

1. Usar a chave para proteger a criação do pedido local.
2. Usar uma chave estável também na chamada ao Mercado Pago.
3. Relacionar a operação externa ao `order.id` por `external_reference` ou equivalente.
4. Retornar o mesmo resultado em retries da mesma tentativa.
5. Usar uma nova chave quando o comprador fizer uma nova tentativa após uma recusa.

O Mercado Pago documenta o uso de `X-Idempotency-Key` em pagamentos Pix e Orders API.

## 6. Cartão de crédito

### Frontend

1. Renderizar o Card Payment Brick ou Payment Brick.
2. Capturar número, validade e CVV dentro do componente do Mercado Pago.
3. Gerar o token no frontend.
4. Enviar ao backend apenas o token, `paymentMethodId`, parcelas e dados do pagador.

### Backend

1. Validar o pedido e recalcular o total.
2. Validar que o token veio no payload, sem persistir seu valor.
3. Criar a order/payment no Mercado Pago.
4. Enviar valor, parcelas, método, e-mail e identificação do pagador.
5. Salvar apenas o ID externo, status e informações não sensíveis.
6. Manter o pedido como `PENDING_PAYMENT` até a confirmação.

O pagamento pode ser aprovado, recusado, ficar pendente de análise ou exigir ação adicional. O webhook deve ser a fonte de atualização.

## 7. Pix

### Frontend

1. Renderizar o Payment Brick ou fluxo Pix do SDK.
2. Enviar ao backend o método Pix, e-mail, documento e o valor calculado pelo frontend apenas como dado informativo.

### Backend

1. Ignorar qualquer valor calculado pelo frontend.
2. Calcular o total a partir dos produtos e frete armazenados.
3. Criar o pagamento com o total do pedido.
4. Retornar QR Code, código copia-e-cola ou ação equivalente retornada pelo provider.
5. Manter o pedido pendente.
6. Confirmar por webhook quando o Pix for recebido.

A documentação oficial do Mercado Pago descreve o QR Code e o código de pagamento para Pix no Checkout Transparente.

## 8. Boleto

O boleto deve seguir o mesmo fluxo assíncrono:

1. Frontend envia `method: BOLETO` e dados do pagador.
2. Backend recalcula o valor.
3. Backend cria o pagamento.
4. Backend retorna linha digitável, URL ou instruções retornadas pelo Mercado Pago.
5. Pedido permanece `PENDING_PAYMENT`.
6. Webhook confirma pagamento ou vencimento.

Não marcar o pedido como pago ao gerar o boleto.

## 9. Cartão de débito

No Checkout Transparente, a disponibilidade depende dos meios habilitados para a conta e da integração escolhida. O Payment Brick documenta cartão de débito virtual Caixa entre as modalidades suportadas. Portanto, o backend deve tratar o método como uma modalidade retornada/configurada pelo Mercado Pago, sem assumir que todo cartão de débito físico estará disponível.

No fluxo técnico, o frontend tokeniza os dados e o backend recebe o token e o `paymentMethodId`, seguindo o mesmo padrão do cartão de crédito.

## 10. Modelo de dados local

O projeto já possui:

- `orders.status`;
- `orders.paymentStatus`;
- `payments.provider`;
- `payments.providerPaymentId`;
- `payments.method`;
- `payments.installments`;
- valor final do pagamento;
- snapshot do endereço e dos itens.

Para o provider real, adicionar:

- `providerEventId` ou tabela de eventos recebidos;
- `externalReference` explícita, se não for derivada de `order.id`;
- `paymentMethodId` não sensível;
- `paidAt` e `failureReason` atualizados pelo webhook;
- payload normalizado para auditoria, sem token ou dados de cartão.

## 11. Webhook

Criar uma rota pública separada:

```text
POST /webhooks/mercado-pago
```

Processamento recomendado:

1. Receber headers e payload bruto.
2. Validar a assinatura `x-signature` usando o segredo da aplicação.
3. Extrair o ID do recurso notificado.
4. Persistir o evento com chave única.
5. Responder rapidamente `200` ou `201`.
6. Buscar o pagamento/order completo na API do Mercado Pago.
7. Validar o valor do provider contra `orders.totalAmount`.
8. Localizar o pedido pela referência externa.
9. Aplicar a transição válida de pagamento/pedido.
10. Ignorar eventos já processados.

Nunca confiar apenas no corpo resumido do webhook para marcar um pagamento como aprovado. O recurso completo deve ser consultado no provider.

## 12. Mapeamento de estados

| Mercado Pago | Pagamento local | Pedido local |
|---|---|---|
| pending/in_process | `PROCESSING` | `PENDING_PAYMENT` |
| approved | `PAID` | `PAID` |
| rejected/cancelled | `FAILED` ou `CANCELLED` | `PENDING_PAYMENT` ou `CANCELLED` conforme regra |
| refunded/charged_back | `REFUNDED` | fluxo de estorno |

O mapeamento final deve ser implementado em um serviço de domínio, não diretamente no controller do webhook.

## 13. Testes obrigatórios

### Cartão

- token válido aprovado;
- cartão recusado;
- pagamento pendente;
- retry com mesma chave;
- token ausente;
- token não persistido em logs ou banco.

### Pix

- QR Code criado;
- webhook de pagamento recebido;
- webhook duplicado;
- webhook com valor divergente;
- pagamento expirado.

### Boleto

- boleto criado;
- pedido permanece pendente;
- confirmação posterior;
- vencimento sem confirmação.

### Webhook

- assinatura válida;
- assinatura inválida;
- evento duplicado;
- evento desconhecido;
- provider indisponível;
- pedido inexistente;
- valor diferente do pedido.

## 14. Referências oficiais

- [API de Checkout Transparente](https://www.mercadopago.com.br/developers/pt/reference/online-payments/checkout-api/overview)
- [Payment Brick](https://www.mercadopago.com.br/developers/pt/docs/checkout-bricks/payment-brick/introduction)
- [Cartões](https://www.mercadopago.com.br/developers/pt/docs/checkout-api-orders/payment-integration/websites/cards)
- [Pix](https://www.mercadopago.com.br/developers/pt/docs/checkout-api-payments/integration-configuration/integrate-pix)
- [Webhooks](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-preferences/payment-notifications)
- [Referência da API](https://www.mercadopago.com.br/developers/pt/reference)

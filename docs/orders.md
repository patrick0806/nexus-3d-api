# Contexto de pedidos

Este documento descreve o uso do módulo de pedidos pela loja e pelo painel administrativo. O carrinho continua sendo responsabilidade do front-end; a API recebe apenas a composição final do checkout.

## Convenções

- Prefixo da API: `/api/v1`.
- Todas as rotas de pedido, exceto a cotação de frete, exigem autenticação.
- O usuário comum só acessa os próprios pedidos.
- O administrador pode consultar pedidos de todos os usuários e alterar o status.
- O checkout exige o header `Idempotency-Key`.
- O endereço é salvo como snapshot no pedido e não é mantido como cadastro separado.
- O estoque não é reservado nem calculado por filamento neste MVP.

## Fluxo da loja

O checkout do front-end deve seguir esta ordem:

1. O cliente escolhe produtos e variações no carrinho local.
2. O cliente informa CEP e estado.
3. A loja consulta a cotação de frete.
4. O cliente escolhe uma forma de pagamento.
5. O front-end envia o checkout com os itens, endereço, frete e dados necessários ao provider.
6. A API cria o pedido de forma idempotente.
7. A interface mostra o estado inicial e orienta o cliente sobre a próxima ação de pagamento.
8. O front-end consulta o pedido novamente para acompanhar a situação.

## Cotação de frete

### Cotar frete

`POST /api/v1/shipping/quote`

Esta é a única rota pública do contexto de pedidos.

```json
{
  "zipCode": "01310-100",
  "originPostalCode": "96020-360",
  "items": [
    {
      "variantId": "uuid-da-variante",
      "quantity": 1
    }
  ]
}
```

O provider Melhor Envio usa `custom_price` e `custom_delivery_time` quando retornados pela API. `originPostalCode` pode ser omitido quando `MELHOR_ENVIO_ORIGIN_POSTAL_CODE` estiver configurado. Dimensões, peso e valor segurado são lidos do produto raiz no banco; o cliente envia somente o ID da variante e a quantidade.

Para autorizar o aplicativo no sandbox, abra `GET /api/v1/shipping/auth/authorize`, autorize o aplicativo e deixe o Melhor Envio redirecionar para a `MELHOR_ENVIO_REDIRECT_URI` configurada. O callback `GET /api/v1/shipping/auth/callback` troca o `code` por tokens e os salva no banco. Os tokens são renovados automaticamente; se o refresh token também expirar, repita a autorização.

### Operação administrativa do envio

Depois que o pedido estiver pago, um administrador pode criar o envio no carrinho com:

```text
POST /api/v1/shipping/{orderNumber}/cart
```

Essa operação é idempotente: se o envio já tiver sido criado, ela retorna o envio existente. O pagamento continua sendo feito manualmente no painel do Melhor Envio nesta primeira etapa. Para consultar o estado atualizado:

```text
POST /api/v1/shipping/{orderNumber}/sync
```

O remetente usado no carrinho deve ser configurado nas variáveis `MELHOR_ENVIO_SENDER_*`. O pedido precisa ter sido cotado pelo provider Melhor Envio para que o ID do serviço e os pacotes calculados sejam preservados.

Variáveis necessárias para o provider:

```text
MELHOR_ENVIO_CLIENT_ID=...
MELHOR_ENVIO_CLIENT_SECRET=...
MELHOR_ENVIO_REDIRECT_URI=https://sua-api.example.com/api/v1/shipping/auth/callback
MELHOR_ENVIO_ORIGIN_POSTAL_CODE=96020360
MELHOR_ENVIO_BASE_URL=https://sandbox.melhorenvio.com.br
MELHOR_ENVIO_USER_AGENT=Nexus 3D (contato tecnico)
```

Neste primeiro momento, o cálculo considera somente endereço. Dimensões, peso e regras reais de transportadora serão adicionados quando o provider de frete for integrado.

## Checkout

### Criar pedido

`POST /api/v1/orders/checkout`

Headers obrigatórios:

```http
Idempotency-Key: checkout-uuid-gerado-pelo-front
Content-Type: application/json
```

Exemplo:

```json
{
  "items": [
    {
      "variantId": "variant-uuid",
      "quantity": 2
    }
  ],
  "shippingAddress": {
    "recipientName": "Patrícia Nicezi",
    "zipCode": "01310-100",
    "street": "Avenida Paulista",
    "number": "1000",
    "complement": "Sala 10",
    "neighborhood": "Bela Vista",
    "city": "São Paulo",
    "state": "SP"
  },
  "shippingMethod": {
    "id": "standard",
    "name": "Entrega padrão",
    "price": 15.9
  },
  "payment": {
    "method": "CARD",
    "token": "token-gerado-pelo-sdk-do-gateway",
    "paymentMethodId": "visa",
    "issuerId": 123,
    "installments": 1,
    "payerEmail": "cliente@example.com",
    "payerDocument": "12345678909"
  }
}
```

Formas de pagamento aceitas atualmente:

- `CARD`: exige `token`, `paymentMethodId`, `installments`, `payerEmail` e `payerDocument`; `issuerId` deve ser enviado quando retornado pelo SDK;
- `PIX`: exige `installments` igual a `1`, `payerEmail` e `payerDocument`;
- `BOLETO`: exige `installments` igual a `1`, `payerEmail` e `payerDocument`.

O token do cartão deve ser criado pelo SDK ou pela integração aprovada do gateway. O front-end não deve enviar número, código de segurança ou validade do cartão para a API da loja quando o provider fornecer tokenização. A API não persiste esse token.

### Idempotência

O `Idempotency-Key` deve ser criado pelo front-end uma vez por tentativa lógica de checkout e reutilizado quando a mesma requisição for repetida por timeout ou falha de rede.

Não gere uma chave nova automaticamente para cada retry. Uma chave diferente representa uma nova tentativa e pode criar outro pedido.

Se a mesma chave for usada com o mesmo payload, a API devolve a resposta armazenada. Se for usada com outro payload, a API rejeita a operação. O front-end deve tratar esse erro como conflito e recuperar o estado do checkout antes de tentar novamente.

## Estados do pedido

O fluxo atual é:

```text
PENDING_PAYMENT -> PAID -> COMPLETED
PENDING_PAYMENT -> CANCELLED
```

Estados `CANCELLED` e `COMPLETED` são finais. Um pedido cancelado não pode ser pago e um pedido concluído não pode voltar ao fluxo de pagamento.

O estado do pagamento possui ciclo próprio, incluindo `PENDING`, `PROCESSING`, `PAID`, `FAILED`, `REFUNDED` e `CANCELLED`. A tela deve exibir o estado do pedido e o estado do pagamento separadamente quando ambos estiverem disponíveis.

## Consultar pedidos do cliente

### Listar pedidos

`GET /api/v1/orders`

Query parameters:

```text
page=1
pageSize=20
status=PENDING_PAYMENT
```

O usuário autenticado recebe somente os próprios pedidos, independentemente da role. O front-end pode usar essa rota para a tela “Meus pedidos”.

### Consultar um pedido

`GET /api/v1/orders/:orderNumber`

O cliente só consegue consultar um pedido que pertença a ele. Use essa rota depois do checkout e na página de acompanhamento do pedido.

O front-end deve aceitar atualização manual da página e repetir a consulta com intervalo controlado enquanto o pagamento estiver pendente. Quando houver webhooks do gateway, a atualização em tempo real poderá ser adicionada posteriormente.

## Cancelamento pelo cliente

### Cancelar pedido

`POST /api/v1/orders/:id/cancel`

O cliente pode cancelar o próprio pedido somente enquanto ele estiver em `PENDING_PAYMENT` e o pagamento estiver `PENDING`.

Exemplo:

```http
POST /api/v1/orders/order-uuid/cancel
```

A operação é transacional e atualiza o pedido e o pagamento juntos. O front-end deve remover ações de pagamento depois de receber sucesso no cancelamento.

## Operações administrativas

Todas as rotas desta seção exigem role `ADMIN`.

### Listar pedidos de todos os usuários

`GET /api/v1/orders`

O administrador usa a mesma rota da loja, mas a API não aplica o filtro pelo usuário. Os filtros de paginação e status continuam disponíveis.

Esse desenho mantém um único contrato de listagem; a diferença de escopo é decidida no servidor pela role da sessão.

### Consultar qualquer pedido

`GET /api/v1/orders/:orderNumber`

O administrador pode consultar qualquer pedido para atendimento, análise de pagamento e operação logística.

### Alterar status

`PATCH /api/v1/orders/:id/status`

```json
{
  "status": "PAID"
}
```

O endpoint valida a máquina de estados. O painel não deve oferecer transições inválidas como opção, mas deve estar preparado para exibir o erro retornado pela API caso outro operador altere o pedido antes da confirmação.

### Informar código de rastreio

`PATCH /api/v1/orders/:id/tracking`

```json
{
  "trackingCode": "BR123456789BR"
}
```

O código é inserido manualmente pelo administrador. Depois da atualização, o cliente consegue visualizar o código no detalhe do próprio pedido.

### Alterar endereço de entrega

`PATCH /api/v1/orders/:id/address`

Somente administradores podem alterar o endereço salvo no pedido. O corpo usa o mesmo formato do endereço enviado no checkout:

```json
{
  "recipientName": "Cliente da Integração",
  "zipCode": "01001-000",
  "street": "Rua Nova",
  "number": "100",
  "complement": "Apto 12",
  "neighborhood": "Centro",
  "city": "São Paulo",
  "state": "SP"
}
```

A alteração atualiza somente o snapshot do endereço. Valores, método e cotação do frete permanecem os mesmos.

## Notificações

O módulo envia notificações mínimas por e-mail para:

- pedido criado;
- pagamento confirmado;
- pedido cancelado;
- código de rastreio informado.

Os templates atuais são deliberadamente simples e podem ser substituídos por templates de produção sem alterar o contrato das rotas.

## Tratamento de erros no front-end

- `401`: sessão ausente ou expirada; redirecionar para autenticação.
- `403`: usuário autenticado, mas sem acesso ao pedido ou à operação.
- `400`: payload inválido ou transição de status não permitida.
- `409`: conflito de idempotência ou alteração concorrente do pedido.
- `422`: validação de campos ou chave de idempotência inválida.

O cliente deve preservar o pedido e a chave de idempotência localmente durante uma falha de rede, para poder consultar o resultado sem criar uma nova operação.

## Limitações atuais e próximos ajustes

- O provider de pagamento ainda é fake no fluxo atual; a documentação de integração real do Mercado Pago está em `docs/mercado-pago-transparent-checkout-backend.md`.
- A cotação de frete ainda é fake e não considera peso ou dimensões.
- A confirmação assíncrona por webhook precisa ser conectada ao provider real.
- Não há controle de estoque por consumo de filamento.
- O carrinho permanece fora da API, conforme definido para o MVP.

# Módulo de Shipping

As rotas de frete foram separadas do módulo de pedidos. O contrato dos payloads e das respostas permanece o mesmo; somente o prefixo das rotas foi alterado.

## Migração de rotas

| Finalidade | Path antigo | Path novo |
| --- | --- | --- |
| Cotar frete | `POST /api/v1/orders/shipping/quote` | `POST /api/v1/shipping/quote` |
| Iniciar autorização | `GET /api/v1/orders/shipping/auth/authorize` | `GET /api/v1/shipping/auth/authorize` |
| Callback OAuth | `GET /api/v1/orders/shipping/auth/callback` | `GET /api/v1/shipping/auth/callback` |
| Criar envio no carrinho | `POST /api/v1/orders/:orderNumber/shipping/cart` | `POST /api/v1/shipping/:orderNumber/cart` |
| Sincronizar etiqueta | `POST /api/v1/orders/:orderNumber/shipping/sync` | `POST /api/v1/shipping/:orderNumber/sync` |

As rotas antigas deixam de ser registradas. O front-end deve trocar somente os paths; não é necessário alterar os payloads.

## Autorização do Melhor Envio

O fluxo continua sendo iniciado pela rota `authorize`. Após a autorização no Sandbox, o callback troca o código por tokens e os salva. A autorização solicita os escopos:

```text
shipping-calculate cart-write orders-read
```

- `shipping-calculate`: cotação;
- `cart-write`: criação do envio no carrinho;
- `orders-read`: consulta dos dados da etiqueta durante a sincronização.

Após a alteração dos escopos, é necessário executar o fluxo de autorização novamente para emitir um token com as novas permissões.

## Fluxos

### Cotação

`POST /api/v1/shipping/quote` continua público e recebe o mesmo payload:

```json
{
  "zipCode": "01310-100",
  "items": [{ "variantId": "uuid", "quantity": 1 }]
}
```

### Operação administrativa

As rotas de criação e sincronização continuam exigindo sessão administrativa:

```text
POST /api/v1/shipping/:orderNumber/cart
POST /api/v1/shipping/:orderNumber/sync
```

O fluxo de criação salva o identificador retornado pelo Melhor Envio no pedido. A sincronização usa esse identificador para atualizar status, código de rastreio e resposta do provider.

# Contexto de catálogo

Este documento descreve como o front-end da loja deve consumir o catálogo e como o painel administrativo deve gerenciar categorias, produtos, variações e imagens.

## Convenções

- Prefixo da API: `/api/v1`.
- As rotas públicas não exigem autenticação.
- A sessão autenticada é enviada pelo mecanismo de sessão já utilizado pela API.
- Usuários comuns só enxergam recursos publicados (`ACTIVE`).
- Operações de gerenciamento exigem a role `ADMIN`.
- Valores monetários podem ser retornados como `string`, pois são persistidos como `numeric` no banco. O front-end deve converter apenas para exibição, sem usar ponto flutuante para cálculos financeiros.

## Fluxo da loja

O fluxo mínimo do front-end é:

1. Listar categorias ativas para montar a navegação.
2. Listar produtos ativos, opcionalmente filtrando por nome ou categoria.
3. Abrir o detalhe do produto pelo `slug`.
4. Selecionar uma variação, quando houver mais de uma.
5. Manter os itens do carrinho somente no front-end.
6. Cotar o frete e enviar o checkout para o contexto de pedidos.

O catálogo não cria carrinho nem reserva estoque. A quantidade escolhida pelo cliente é enviada somente no checkout.

## Categorias públicas

### Listar categorias

`GET /api/v1/categories`

Query parameters:

```text
page=1
pageSize=20
name=suporte
```

Exemplo:

```http
GET /api/v1/categories?page=1&pageSize=20&name=suporte
```

A rota pública considera somente categorias ativas. O retorno é paginado e contém os metadados de paginação usados pelas telas de navegação.

### Buscar categoria pelo slug

`GET /api/v1/categories/:slug`

Exemplo:

```http
GET /api/v1/categories/organizadores
```

Use essa rota para uma página de categoria ou para validar o contexto da navegação. Produtos da categoria devem ser carregados pela listagem de produtos usando `categoryId`.

## Produtos públicos

### Listar produtos

`GET /api/v1/products`

Query parameters disponíveis:

```text
page=1
pageSize=20
name=vaso
categoryId=uuid-da-categoria
status=ACTIVE
```

Exemplo:

```http
GET /api/v1/products?page=1&pageSize=12&categoryId=cat-uuid
```

Para a loja, normalmente basta enviar `page`, `pageSize`, `name` e `categoryId`. Mesmo que o cliente envie outro status, usuários não administradores não conseguem consultar produtos arquivados.

Cada item da listagem inclui os dados necessários para cards de produto, incluindo categorias, variações e imagens. O front-end deve escolher a imagem principal conforme a ordenação retornada e apresentar a variação adequada antes de enviar o pedido.

### Buscar produto pelo slug

`GET /api/v1/products/:slug`

Exemplo:

```http
GET /api/v1/products/vaso-geometrico
```

Use o `slug` nas URLs da loja. A página de detalhe deve:

- exibir nome, descrição e imagens;
- mostrar somente variações ativas para compra;
- apresentar o preço da variação selecionada;
- considerar desconto e preço final conforme o contrato retornado;
- bloquear a ação de compra quando não houver variação disponível.

Produtos arquivados não ficam disponíveis para usuários comuns.

## Temas

Temas são opcionais e cada produto pode estar associado a no máximo um tema por meio de `themeId`. A associação pode ser informada na criação do produto ou alterada na edição; envie `themeId: null` para removê-la.

### Listar temas

`GET /api/v1/themes?page=1&pageSize=20&name=minimalista`

A listagem segue o mesmo envelope paginado das categorias, com `page`, `pageSize`, `totalElements`, `totalPages` e `content`. Usuários comuns visualizam apenas temas ativos; administradores podem filtrar por `isActive`.

### Gerenciar temas

Administradores podem usar `POST /api/v1/themes`, `PATCH /api/v1/themes/:id`, `GET /api/v1/themes/:slug` e `DELETE /api/v1/themes/:id`. Um tema associado a produtos não pode ser removido.

Categorias e temas possuem `imageUrl` e `imageKey`. Para iniciar um upload, use `POST /api/v1/categories/:id/generate-image-url` ou `POST /api/v1/themes/:id/generate-image-url` com `{ "contentType": "image/webp" }`. A URL retornada é pré-assinada para o bucket existente; as chaves são gravadas em `Categoria/<slug>.<extensão>` e `Tema/<slug>.<extensão>`, dentro da pasta do ambiente (`DEV` ou `PROD`).

## Estrutura esperada de produto

Os nomes exatos dos campos devem ser conferidos pelo contrato OpenAPI gerado pela aplicação, mas o agregado possui estes conceitos:

```json
{
  "id": "product-uuid",
  "name": "Vaso geométrico",
  "slug": "vaso-geometrico",
  "description": "Descrição do produto...",
  "status": "ACTIVE",
  "categories": [],
  "variants": [
    {
      "id": "variant-uuid",
      "name": "Pequeno",
      "status": "ACTIVE",
      "price": "49.90",
      "discount": 0,
      "stock": 0,
      "attributes": {
        "color": "preto"
      }
    }
  ],
  "images": []
}
```

O campo `stock` ainda não representa um controle detalhado de filamento ou capacidade de produção. Ele deve ser tratado como a disponibilidade simples atualmente exposta pela API.

## Gerenciamento administrativo

Todas as rotas desta seção exigem sessão autenticada com role `ADMIN`.

### Criar produto

`POST /api/v1/products`

Exemplo mínimo:

```json
{
  "name": "Vaso geométrico",
  "description": "Vaso impresso em 3D para decoração.",
  "status": "ACTIVE",
  "price": 49.9,
  "stock": 0,
  "discount": 0,
  "attributes": {
    "material": "PLA"
  },
  "categoryId": "category-uuid"
}
```

Regras principais:

- `name`: entre 1 e 100 caracteres;
- `description`: entre 20 e 1000 caracteres;
- `price`: número maior ou igual a zero;
- `stock`: inteiro maior ou igual a zero;
- `discount`: inteiro maior ou igual a zero;
- `categoryId`: UUID de uma categoria válida.

### Atualizar produto

`PATCH /api/v1/products/:id`

Use essa rota para alterar os dados administrativos do produto. A atualização deve ser parcial, enviando somente os campos modificados. O painel deve tratar `ARCHIVED` como indisponível para novas compras.

### Excluir produto

`DELETE /api/v1/products/:id`

Retorna `204` quando a remoção é concluída. O painel deve pedir confirmação antes de executar a operação, pois ela também remove as imagens associadas.

### Gerenciar variações

Criar:

`POST /api/v1/products/:productId/variants`

```json
{
  "name": "Grande",
  "description": "Versão maior do produto.",
  "status": "ACTIVE",
  "price": 79.9,
  "stock": 0,
  "discount": 0,
  "attributes": {
    "color": "branco",
    "size": "grande"
  }
}
```

Atualizar:

`PATCH /api/v1/products/:productId/variants/:variantId`

Excluir:

`DELETE /api/v1/products/:productId/variants/:variantId`

O painel deve impedir que uma variação arquivada seja selecionada como opção de compra. Antes de excluir uma variação, prefira arquivá-la quando for importante preservar o histórico do produto.

### Gerenciar imagens

O fluxo de imagens é dividido em duas etapas:

1. Solicitar uma URL de upload:

   `POST /api/v1/products/generate-image-url`

2. Enviar o arquivo para o storage usando a URL retornada.
3. Associar a imagem ao produto:

   `POST /api/v1/products/:productId/images`

4. Remover uma imagem quando necessário:

   `DELETE /api/v1/products/:productId/images/:imageId`

5. Ordenar as imagens do produto ou de uma variação:

   `PATCH /api/v1/products/:productId/images/order`

   ```json
   {
     "variantId": "variant-uuid",
     "images": [
       { "id": "image-uuid-2", "position": 0 },
       { "id": "image-uuid-1", "position": 1 }
     ]
   }
   ```

   `variantId` é opcional. Sem ele, a ordenação se aplica somente às imagens do produto; com ele, somente às imagens da variação informada.

O front-end administrativo deve aguardar a confirmação do upload antes de salvar a referência da imagem no produto. Também deve exibir estado de carregamento e permitir repetir o upload quando a URL expirar.

### Gerenciar categorias

Criar:

`POST /api/v1/categories`

```json
{
  "name": "Decoração",
  "isActive": true
}
```

Atualizar:

`POST /api/v1/categories/:id`

> A atualização de categoria atualmente usa `POST`, e não `PATCH`. O front-end deve seguir esse contrato até que a API seja alterada.

Excluir:

`DELETE /api/v1/categories/:id`

Uma categoria associada a produtos não pode ser removida. Nesse caso, o painel deve orientar o administrador a desassociar os produtos ou desativar a categoria.

## Autorização no front-end

O front-end pode esconder ações administrativas com base na role do usuário, mas não deve depender disso como mecanismo de segurança. A API continua sendo a autoridade final.

Para montar o contexto do usuário:

`GET /api/v1/users/me`

Para a tela administrativa de usuários:

`GET /api/v1/users`

Uma resposta `401` deve levar o cliente para o fluxo de autenticação. Uma resposta `403` deve ser tratada como falta de permissão, sem tentar repetir a requisição.

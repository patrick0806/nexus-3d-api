<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ pnpm install
```

## Compile and run the project

```bash
# development
$ pnpm run start

# watch mode
$ pnpm run start:dev

# production mode
$ pnpm run start:prod
```

## Run tests

```bash
# unit tests
$ pnpm run test:unit

# e2e tests
$ pnpm run test:e2e

# test coverage
$ pnpm run test:cov
```

## Popular dados de teste

Depois de aplicar as migrations, execute:

```bash
$ pnpm run db:seed
```

O seed é idempotente e cria 5 categorias e 20 produtos 3D, com variantes, categorias e URLs externas de imagens usadas apenas como placeholders de desenvolvimento.

### Criar o primeiro administrador

O primeiro administrador deve ser criado diretamente no banco, antes do primeiro login administrativo. Execute o comando em um terminal interativo; ele solicitará nome, e-mail e senha, sem salvar a senha no servidor:

```bash
pnpm run db:create-admin
```

O comando também aceita `ADMIN_NAME`, `ADMIN_EMAIL` e `ADMIN_PASSWORD` quando for necessário executá-lo em CI ou em um ambiente sem terminal interativo. Nesse caso, forneça as três variáveis apenas durante a execução e não as salve na configuração permanente do servidor.

O script é intencionalmente limitado à criação do primeiro admin: se já existir um administrador ou o e-mail informado já estiver cadastrado, ele será interrompido sem alterar dados.

O script cria o usuário ativo, com e-mail verificado e role `ADMIN`. A senha nunca é exibida e é armazenada usando o mesmo formato `scrypt` usado pelo login da API.

## Deployment

### GitHub Actions

Every pull request targeting `master` runs the `Unit tests` check. Integration tests are intentionally not part of this required check because they need external infrastructure and credentials.

After the first workflow run, configure the repository branch protection/ruleset for `master` and mark `Unit tests` as a required status check. Also enable the option that requires the branch to be up to date before merging if that is desired by the team.

After a successful merge to `master`, the workflow builds and publishes the API image to GitHub Container Registry:

```text
ghcr.io/<owner>/<repository>:latest
```

The workflow uses the built-in `GITHUB_TOKEN`; no registry secret is required. The repository/package must allow GitHub Actions to write packages.

### Docker

Build and run the API locally:

```bash
docker build -t api .
docker run --env-file .env -p 3005:3005 api
```

The API listens on `0.0.0.0:3005` inside the container. Its base URL is `http://localhost:3005/api`, and the API reference is available at `http://localhost:3005/api/docs`.

The container still requires the environment variables listed in `.env`; the database, mail, AWS and Mercado Pago services are not bundled into the image.

No Coolify, configure o Build Pack como `Dockerfile` para usar a imagem deste projeto. Se utilizar o Railpack, mantenha `NODE_ENV=prod` como variável somente de runtime, não disponível durante o build.

No Coolify, configure o comando de pré-deploy como `node scripts/migrate.mjs` para aplicar as migrations antes de iniciar uma nova versão. Use o comando `node` diretamente, sem `pnpm`, pois o container final roda como usuário não-root e não deve tentar reinstalar ou alterar `node_modules`. O container não executa migrations automaticamente no `CMD`, evitando que múltiplas réplicas tentem migrar simultaneamente.

`DATABASE_URL` precisa usar a URL interna do PostgreSQL do Coolify. Não use `localhost` ou `127.0.0.1`: dentro do container da API esses endereços apontam para a própria API, causando `ECONNREFUSED` em `:5432`. Copie o valor exibido em PostgreSQL → Access → Postgres URL (internal) e disponibilize-o também nas variáveis do serviço da API e no comando de deploy.

For local development, the integration tests remain available separately:

```bash
pnpm run test:e2e
```

## Observability

In production applications, observability is essential for understanding how your system behaves, detecting issues early, and maintaining reliable performance.

[NestJS Observe](https://observe.nestjs.com) automatically instruments your NestJS application, giving you deep visibility into your system with minimal setup:

- **Distributed tracing:** Follow requests across services and understand how they flow through your system.
- **Waterfall analysis:** Visualize request execution and identify slow operations, bottlenecks, and unexpected delays.
- **Performance analysis:** Analyze application performance in real time and quickly pinpoint areas that need optimization.
- **Metrics:** Track key application and infrastructure metrics to understand system health and performance trends.
- **Logging:** Centralize and correlate logs with traces and other telemetry to make debugging easier.
- **Error tracking:** Detect errors quickly and investigate their root causes with the surrounding context.
- **SLA monitoring:** Track service-level objectives and identify when your application is approaching or exceeding defined thresholds.
- **Alarms and alerts:** Set up alerts for critical errors, performance degradation, SLA violations, and other anomalies so your team can react quickly.

To add it to this project:

```bash
$ pnpm install @nestjs/observe
```

Then follow the [setup guide](https://docs.nestjs.com/observability/overview) - it takes a single import and an app key.

The free plan needs no payment details and covers 300,000 events a month. You can also browse the [live demo](https://www.observe-demo.nestjs.com/dashboard) first - the whole dashboard over a busy service's data, with nothing to install.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Auto-instrument your application with [NestJS Observe](https://observe.nestjs.com). Distributed tracing, metrics, and logging made easy. Error tracking and performance monitoring for your NestJS applications.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).

# Nuada CLI

English first. Português abaixo.

## English

Nuada CLI 2.0.0 generates pnpm + Turborepo monorepos with an Express API, Next.js or React web, and Expo mobile.

### Install

```shell
npm install nuada -g
yarn global add nuada
```

Node.js `>=20`. Generated projects use pnpm.

### Create a project

```shell
nuada new my-app --yes --full
```

Slice flags: `--full`, `--api-only`, `--web-only`, `--mobile-only`, `--api-web`, `--api-mobile`, `--mobile-web`. No slice flag means `--full`.

Web: `--next` (default) or `--react`.

`nuada new` writes `nuada.config.json`, command skills, stack skills, CI, and the quality gate.

### Generate structure

Read `nuada.config.json`, then run `make:*` from the project root. See [docs/commands.md](docs/commands.md).

Canonical API path: `apps/api/src/context/`.

### Docs

- [docs/commands.md](docs/commands.md)
- [docs/architecture.md](docs/architecture.md)
- [docs/setup.md](docs/setup.md)
- [docs/migration-v1.md](docs/migration-v1.md)
- [docs/llm/commands.md](docs/llm/commands.md)
- [AGENTS.md](AGENTS.md)

## Português

A Nuada CLI 2.0.0 gera monorepos pnpm + Turborepo com API Express, web Next.js ou React, e mobile Expo.

```shell
npm install nuada -g
nuada new my-app --yes --full
```

Sem flag de recorte, `nuada new` equivale a `--full`. O padrão do web é Next.js.

O projeto gerado recebe `nuada.config.json`, skills, CI e quality gate. Use os `make:*` para criar estrutura. Não migramos projetos v1 automaticamente; veja [docs/migration-v1.md](docs/migration-v1.md).

## License

MIT - see LICENSE

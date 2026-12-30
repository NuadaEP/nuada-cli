# Setup

English first. Português abaixo.

## English

Requirements: Node.js 20 or newer, pnpm 9 or newer.

### CLI from this repository

```shell
pnpm install
pnpm test
pnpm build
pnpm link --global
```

Until a release is published, run `node bin/nuada` from this repository or link the local package. Generated projects use pnpm.

### Generated project

```shell
nuada new my-app --yes --full
cd my-app
pnpm install
```

`--yes` skips prompts. RSA stays off unless you pass `--rsa`. Interactive setup asks `Configure RSA for JWT?` when the project includes the API.

The generated API enables Helmet, CORS, and a rate limiter. Commit `pnpm-lock.yaml` after the first install so CI can use `--frozen-lockfile`.

If the database is a server, start Docker Compose, then generate and migrate Prisma:

```shell
docker compose up -d
pnpm --filter my-app/database exec prisma generate
pnpm --filter my-app/database exec prisma migrate dev --name init
```

Then:

```shell
pnpm test
pnpm build
```

Read `AGENTS.md`, `nuada.config.json`, and `nuada.manifest.json` before adding modules.

## Português

Requisitos: Node.js 20 ou mais novo, pnpm 9 ou mais novo.

Instale a CLI a partir deste repositório com `pnpm install`, `pnpm build` e `pnpm link --global`.

No projeto gerado, rode `pnpm install` e grave o `pnpm-lock.yaml`. `--yes` não configura RSA; passe `--rsa` se quiser chaves RS256. A API gerada já sobe com Helmet, CORS e rate limiter. Se o banco for servidor, suba o Docker Compose e rode o Prisma. Depois `pnpm test` e `pnpm build`.

Leia `AGENTS.md`, `nuada.config.json` e `nuada.manifest.json` antes de criar módulos.

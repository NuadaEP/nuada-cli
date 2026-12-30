# Nuada CLI

English first. Português abaixo.

## English

Nuada CLI 2.0.0 generates a pnpm + Turborepo monorepo: Express API, Next.js or React web with Tailwind, and Expo mobile with NativeWind.

Generated API code uses `types-ddd` `Result`, `BaseRepository`, Zod HTTP validators, and Prisma. The canonical API path is `apps/api/src/context/`.

### Install

Requirements: Node.js `>=20` and pnpm.

This repository is the source of the CLI. Until a release is published, install from source:

```shell
git clone https://github.com/NuadaEP/nuada-cli.git
cd nuada-cli
pnpm install
pnpm build
pnpm link --global
```

Or run the CLI without a global link:

```shell
node bin/nuada --help
```

Generated projects always use pnpm. Do not publish this package unless asked.

### First project

```shell
nuada new my-app --yes --full
cd my-app
pnpm install
pnpm test
```

Slice flags: `--full` (default), `--api-only`, `--web-only`, `--mobile-only`, `--api-web`, `--api-mobile`, `--mobile-web`.

Web: `--next` (default) or `--react`.

`nuada new` writes `nuada.config.json`, `nuada.manifest.json`, skills, CI, and the quality gate. Generated APIs enable Helmet, CORS, and a rate limiter. Interactive setup asks whether to configure RSA; `--yes` leaves RSA off unless you pass `--rsa`. The sample context shows Result, Zod, BaseRepository, and a Tailwind or NativeWind screen.

### Commands

Run `nuada generate` from the generated project root to pick what to create from a menu. Run `make:*` and `recipe:*` from the generated project root.

| Request         | Command                                           |
| --------------- | ------------------------------------------------- |
| Guided menu     | `nuada generate`                                  |
| CRUD module     | `nuada recipe:crud billing invoice amount:number` |
| JWT auth        | `nuada recipe:auth`                               |
| Upload          | `nuada recipe:upload`                             |
| Model           | `nuada make:model billing invoice amount:number`  |
| Adapter         | `nuada make:adapter mail --yes --context billing` |
| Public endpoint | `nuada make:controller billing invoice --public`  |

`make:*` and `recipe:*` accept `--dry-run` and `--json`.

See [docs/commands.md](docs/commands.md).

### Architecture

controller → use-case → domain → repository. Domain does not import Express, HTTP, or Prisma. Endpoints are private unless they use `@Public()`.

See [docs/architecture.md](docs/architecture.md).

### LLMs

Read `AGENTS.md`, `nuada.config.json`, and `nuada.manifest.json`. Pass `--yes`. Do not invent generated structure. After a command, read `docs/llm/last-delta.md`.

See [docs/llm.md](docs/llm.md) and [docs/llm/commands.md](docs/llm/commands.md).

### Docs

- [docs/setup.md](docs/setup.md)
- [docs/commands.md](docs/commands.md)
- [docs/architecture.md](docs/architecture.md)
- [docs/llm.md](docs/llm.md)
- [docs/llm/commands.md](docs/llm/commands.md)
- [docs/migration-v1.md](docs/migration-v1.md)
- [AGENTS.md](AGENTS.md)

## Português

A Nuada CLI 2.0.0 gera um monorepo pnpm + Turborepo com API Express, web Next.js ou React com Tailwind, e mobile Expo com NativeWind.

A API gerada usa `Result` do `types-ddd`, `BaseRepository`, validadores Zod e Prisma. O caminho canônico é `apps/api/src/context/`.

Instale a partir deste repositório com `pnpm install`, `pnpm build` e `pnpm link --global`. Projetos gerados usam pnpm.

```shell
nuada new my-app --yes --full
```

Sem flag de recorte, `nuada new` equivale a `--full`. O padrão do web é Next.js. A API gerada inclui Helmet, CORS e rate limiter. O setup interativo pergunta se deve configurar RSA; `--yes` deixa RSA desligado, salvo `--rsa`. Use `make:*` e `recipe:*` para criar estrutura. Não publique no npm a menos que peçam. Não migramos projetos v1 automaticamente; veja [docs/migration-v1.md](docs/migration-v1.md).

## License

MIT - see LICENSE

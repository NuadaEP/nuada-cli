# Commands

English first. Português abaixo.

## English

Run commands from the generated project root unless you are creating a project. Pass `--yes` and answer flags. `--help` prints the flags for a command.

`make:*` and `recipe:*` accept `--dry-run` (show files and diffs, write nothing) and `--json` (machine-readable result).

### `nuada generate`

Interactive menu for humans. With no arguments it asks `What do you want to create?`, lists options such as CRUD, JWT authentication, and upload, then asks for the fields that choice needs. It then runs the matching `recipe:*` or `make:*` command.

Scripts and LLMs should keep calling `recipe:*` and `make:*` with flags. Those commands do not start the generate menu. `nuada generate --yes` and `nuada generate --json` fail and point at the direct commands.

### `nuada new <project-name>`

Creates a pnpm + Turborepo monorepo.

Slice flags: `--full` (default), `--api-only`, `--web-only`, `--mobile-only`, `--api-web`, `--api-mobile`, `--mobile-web`.

Web: `--next` (default) or `--react`.

API setup: `--database postgresql|mysql|sqlite|sqlserver|mongodb|cockroachdb`, `--protocol rest|graphql`, `--auth jwt|oauth|none`, `--oauth:<strategy>`, `--ttl <minutes>`, `--rsa` or `--no-rsa`.

`--yes` skips prompts and uses defaults for missing answers. The RSA default is off, so `--yes` keeps HMAC JWT (`JWT_SECRET`) unless you pass `--rsa`.

Interactive `nuada new` asks whether to configure RSA when the slice includes the API. Answer `yes` to generate `apps/api/keys/private.pem` and `apps/api/keys/public.pem` and sign JWTs with RS256. Answer `no` to skip RSA.

Generated API apps enable Helmet, CORS, and a rate limiter in `apps/api/src/app.ts`. Tune `CORS_ORIGIN`, `RATE_LIMIT_WINDOW_MS`, and `RATE_LIMIT_MAX` in `.env`.

The command writes `nuada.config.json`, `nuada.manifest.json`, skills, CI, and the quality gate.

### Recipes

One-screen shortcuts that wrap existing generators:

- `nuada recipe:crud <context> <name> <field:type> [...]` — same artifacts as `make:scaffold`
- `nuada recipe:auth` — JWT authentication
- `nuada recipe:upload` — upload middleware with default cardinality and MIME types

### API

- `nuada make:authentication` (`make:auth`): `--jwt` (default) or `--oauth:<strategy>`
- `nuada make:controller <context> <name> [--public]`
- `nuada make:model <context> <name> <field:type> [...] [--aggregate]`
- `nuada make:scaffold <context> <name> <field:type> [...]`
- `nuada make:validator <name> <field:type> [...]`
- `nuada make:http [--fetch|--axios]`
- `nuada make:multer`
- `nuada make:adapter <name> [--context <bounded-context>|shared]` (prompts for target without `--context`)

Canonical path: `apps/api/src/context/`. Tests: `apps/api/test/`.

`make:model` and `make:scaffold` also write contract tests under `apps/api/test/context/<context>/contracts/`.

### Web and mobile

Web apps ship with Tailwind; Expo apps with NativeWind. Shared `packages/ui` tokens and layout components (`NuadaPage`, `nuadaStyles`) are used in sample pages and generator output.

- `nuada make:page --web|--mobile <name>`
- `nuada make:component --web|--mobile <name>`
- `nuada make:context --web|--mobile <name> [field:type ...]`

## Português

Rode os comandos na raiz do projeto gerado, exceto ao criar o projeto. Passe `--yes` e as flags de resposta.

`make:*` e `recipe:*` aceitam `--dry-run` e `--json`.

### `nuada generate`

Menu interativo para humanos. Sem argumentos, pergunta o que criar, mostra as opções e pede os campos do comando escolhido. Depois chama a receita ou o `make:*` correspondente.

Scripts e LLMs devem continuar usando `recipe:*` e `make:*` com flags. Esses comandos não abrem o menu. `nuada generate --yes` e `nuada generate --json` falham e apontam para os comandos diretos.

### `nuada new <project-name>`

Cria um monorepo pnpm + Turborepo.

Flags de recorte: `--full` (padrão), `--api-only`, `--web-only`, `--mobile-only`, `--api-web`, `--api-mobile`, `--mobile-web`.

Web: `--next` (padrão) ou `--react`.

Setup da API: `--database`, `--protocol`, `--auth`, `--oauth:<strategy>`, `--ttl`, `--rsa` ou `--no-rsa`.

`--yes` pula as perguntas e usa os padrões. O padrão de RSA é desligado: `--yes` mantém JWT HMAC (`JWT_SECRET`), a menos que você passe `--rsa`.

No modo interativo, `nuada new` pergunta se deve configurar RSA quando o recorte inclui a API. Responda `yes` para gerar as chaves e assinar JWT com RS256. Responda `no` para pular RSA.

A API gerada liga Helmet, CORS e um rate limiter em `apps/api/src/app.ts`.

O comando grava `nuada.config.json`, `nuada.manifest.json`, skills, CI e o quality gate.

### Receitas

- `nuada recipe:crud <context> <name> <field:type>`
- `nuada recipe:auth`
- `nuada recipe:upload`

### API

- `nuada make:authentication` (`make:auth`)
- `nuada make:controller <context> <name> [--public]`
- `nuada make:model <context> <name> <field:type> [...] [--aggregate]`
- `nuada make:scaffold <context> <name> <field:type> [...]`
- `nuada make:validator <name> <field:type> [...]`
- `nuada make:http [--fetch|--axios]`
- `nuada make:multer`
- `nuada make:adapter <name> [--context <bounded-context>|shared]`

Caminho canônico: `apps/api/src/context/`. Testes: `apps/api/test/`.

### Web e mobile

Web com Tailwind; mobile com NativeWind. Tokens e layouts compartilhados em `packages/ui` (`NuadaPage`, `nuadaStyles`) nas páginas de exemplo e na saída dos geradores.

- `nuada make:page --web|--mobile <name>`
- `nuada make:component --web|--mobile <name>`
- `nuada make:context --web|--mobile <name> [field:type ...]`

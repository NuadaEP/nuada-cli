# Commands

English first. Português abaixo.

## English

Run commands from the generated project root unless you are creating a project.

### `nuada new <project-name>`

Creates a pnpm + Turborepo monorepo.

Slice flags: `--full` (default), `--api-only`, `--web-only`, `--mobile-only`, `--api-web`, `--api-mobile`, `--mobile-web`.

Web: `--next` (default) or `--react`.

API setup: `--database postgresql|mysql|sqlite|sqlserver|mongodb|cockroachdb`, `--protocol rest|graphql`, `--auth jwt|oauth|none`, `--oauth:<strategy>`, `--ttl <minutes>`.

`--yes` skips prompts and uses defaults for missing answers. `--help` prints the command flags.

The command writes `nuada.config.json`, skills, CI, and the quality gate.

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

### Web and mobile

Web apps ship with Tailwind; Expo apps with NativeWind. Shared `packages/ui` tokens and layout components (`NuadaPage`, `nuadaStyles`) are used in sample pages and generator output.

- `nuada make:page --web|--mobile <name>`
- `nuada make:component --web|--mobile <name>`
- `nuada make:context --web|--mobile <name> [field:type ...]`

## Português

Rode os comandos na raiz do projeto gerado, exceto ao criar o projeto.

### `nuada new <project-name>`

Cria um monorepo pnpm + Turborepo.

Flags de recorte: `--full` (padrão), `--api-only`, `--web-only`, `--mobile-only`, `--api-web`, `--api-mobile`, `--mobile-web`.

Web: `--next` (padrão) ou `--react`.

Setup da API: `--database`, `--protocol`, `--auth`, `--oauth:<strategy>`, `--ttl`.

`--yes` pula as perguntas e usa os padrões. `--help` mostra as flags do comando.

O comando grava `nuada.config.json`, skills, CI e o quality gate.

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

# How LLMs should use Nuada

English first. Português abaixo.

## English

Use the CLI. Do not recreate generated folders, controllers, Prisma models, pages, or components by hand.

### Before any command

1. If `nuada.config.json` is missing, the project does not exist. Run `nuada new`.
2. Read `nuada.config.json` for the slice (`apps.api`, `apps.web`, `apps.mobile`).
3. Read `nuada.manifest.json` for contexts, models, adapters, and routes.
4. Read `AGENTS.md` and the matching skill (`nuada-cli`, `nuada-new`, `nuada-api`, `nuada-web`, `nuada-mobile`).

### Run commands

Pass `--yes` and the answer flags. Do not start interactive prompts. Do not run `nuada generate`; that menu is for humans.

Prefer `--dry-run --json` when you need the file list and diff without writing.

```shell
nuada make:scaffold billing invoice amount:number --dry-run --json
```

Map the request:

| Request | Command |
| --- | --- |
| New project | `nuada new <name> --yes --full` (`--rsa` enables RS256 keys; default is HMAC) |
| CRUD | `nuada recipe:crud <context> <name> <field:type>` |
| JWT | `nuada recipe:auth` |
| Upload | `nuada recipe:upload` |
| Adapter | `nuada make:adapter <name> --yes --context <context>\|shared` |
| Public route | `nuada make:controller <context> <name> --public` |
| Add a field | skill `nuada-add-field` (no in-place `make:*`) |

Exact flags: [docs/llm/commands.md](llm/commands.md).

### After a command

1. Read `docs/llm/last-delta.md` for the files that changed.
2. Confirm paths under `apps/api/src/context/` and the parallel `test/` tree.
3. Edit only domain rules the generator does not cover.
4. If a command fails, the error includes `Next:` and usually `Example:`. Run that next command.

### Must not invent

- API paths outside `apps/api/src/context/`
- Domain imports of Express, HTTP, or Prisma
- A second generator for work a `make:*` already does
- Interactive answers when flags exist

## Português

Use a CLI. Não recrie pastas, controllers, models Prisma, páginas ou componentes gerados.

Leia `nuada.config.json`, `nuada.manifest.json` e `AGENTS.md`. Passe `--yes`. Não rode `nuada generate`; esse menu é para humanos. Prefira `--dry-run --json` para ver o diff. Depois do comando, leia `docs/llm/last-delta.md`. Se falhar, a mensagem traz `Next:` e um exemplo.

# AGENTS.md

This repository is the Nuada CLI. Generate fixtures with the same commands a user runs.

## Flow

controller → use-case → domain → repository. Domain does not import Express, HTTP, or Prisma.

## Commands

| Request          | Command                                                       |
| ---------------- | ------------------------------------------------------------- |
| Create a project | `nuada new <name> --yes --full`                               |
| Human menu       | `nuada generate` (interactive; LLMs must not use this)        |
| CRUD module      | `nuada recipe:crud <context> <name> <field:type>`             |
| Model            | `nuada make:model <context> <name> <field:type>`              |
| JWT auth         | `nuada recipe:auth`                                           |
| Upload           | `nuada recipe:upload`                                         |
| Adapter          | `nuada make:adapter <name> --yes --context <context>\|shared` |
| Public endpoint  | `nuada make:controller <context> <name> --public`             |

`make:*` and `recipe:*` accept `--dry-run` and `--json`.

## Must not invent

- Express controllers, Prisma models, pages, or components when a `nuada make:*` exists
- API paths outside `apps/api/src/context/`
- Interactive prompts, including `nuada generate`; pass `--yes` and answer flags
- npm publish unless asked

## Links

- Skills: `.agents/skills/nuada-cli`
- Flags: `docs/llm/commands.md`
- Human docs: `readme.md`, `docs/commands.md`, `docs/architecture.md`
- Layout: `src/`, `src/templates/`, `__tests__/`, `scripts/quality/`
- Checks: `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm build`

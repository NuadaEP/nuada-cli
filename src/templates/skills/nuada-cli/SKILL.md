---
name: nuada-cli
description: Drive Nuada CLI commands instead of writing generated structure by hand. Use when creating a project, module, model, controller, page, component, context, auth, upload, validator, or scaffold.
---

# nuada-cli

Read `nuada.config.json` and `nuada.manifest.json` first. Then pick a `nuada` command. Do not recreate folders, boilerplate, parallel tests, or wiring that a command already writes.

## When to use

- Create a project, bounded context, model, controller, page, component, React context, auth, upload, validator, or scaffold.
- The user asks for structure that `nuada new`, `nuada make:*`, or `nuada recipe:*` already generates.

## Commands

| Setup | Skill |
| --- | --- |
| No `nuada.config.json` | `nuada-new` |
| `apps.api` | `nuada-api` |
| `apps.web` | `nuada-web` |
| `apps.mobile` | `nuada-mobile` |

Exact flags live in `references/commands.md` and in `docs/llm/commands.md`.

`make:*` and `recipe:*` accept `--dry-run` and `--json`. Prefer those flags when you need the file list without writing.

## After the command

1. Confirm `nuada.config.json` still matches the slice.
2. Read `docs/llm/last-delta.md` and `nuada.manifest.json`.
3. Confirm the generated files exist under the canonical paths (`apps/api/src/context/`, parallel `test/` folders).
4. Edit only domain rules the generator does not cover.

## Do not

- Write a controller, model, page, or component by hand when a `nuada make:*` exists.
- Invent paths outside `apps/api/src/context/`.
- Use interactive prompts, including `nuada generate`. Pass `--yes` and the answer flags.

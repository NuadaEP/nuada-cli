# AGENTS.md

This repository is the Nuada CLI. Generate fixtures with the same commands a user runs.

## First step

Use the `nuada-cli` skill in `.agents/skills/nuada-cli`. Do not recreate generated project structure by hand.

| Need             | Skill          |
| ---------------- | -------------- |
| Create a project | `nuada-new`    |
| API artifacts    | `nuada-api`    |
| Web artifacts    | `nuada-web`    |
| Mobile artifacts | `nuada-mobile` |

Exact flags: `docs/llm/commands.md`.

## Layout

- CLI source: `src/`
- Templates: `src/templates/`
- Command skills: `src/templates/skills/`
- Vendored stack skills: `src/templates/vendor-skills/`
- Tests: `__tests__/`
- Quality gate: `scripts/quality/` and `quality/baseline.json`

## Commands

```shell
pnpm test
pnpm lint
pnpm typecheck
pnpm build
```

`nuada new` writes a pnpm + Turborepo monorepo, installs skills for the chosen slice, and adds CI plus the quality gate.

## Do not

- Publish to npm unless asked
- Write Express controllers, Prisma models, pages, or components by hand when a `nuada make:*` exists
- Invent API paths outside `apps/api/src/context/`

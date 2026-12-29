---
name: nuada-api
description: Generate Express API structure with Nuada make commands. Use when apps/api exists and the request is auth, controller, model, scaffold, validator, upload, adapter, or HTTP client.
---

# nuada-api

Requires `apps/api` in `nuada.config.json`. Map the request to a command. Then edit domain rules only.

## Map

| Request | Command |
| --- | --- |
| CRUD | `nuada recipe:crud <context> <name> <field:type>` |
| Auth | `nuada recipe:auth` or `nuada make:authentication --jwt` |
| Controller / resolver | `nuada make:controller <context> <name> [--public]` |
| Model | `nuada make:model <context> <name> <field:type>` |
| Full module | `nuada make:scaffold <context> <name> <field:type>` |
| Validator | `nuada make:validator <name> <field:type>` |
| HTTP client | `nuada make:http --fetch` or `--axios` |
| Upload | `nuada recipe:upload` or `nuada make:multer --yes --cardinality single --mime all` |
| Outbound adapter | `nuada make:adapter <name> --yes --context <context>\|shared` |
| Add a field | skill `nuada-add-field` |
| Public endpoint | skill `nuada-public-endpoint` |

`make:*` and `recipe:*` accept `--dry-run` and `--json`.

## After the command

Check `apps/api/src/context/<context>/`, HTTP Zod validators in `infra/presentation/validators/`, parallel tests in `apps/api/test/context/<context>/`, contract tests in `contracts/`, SDK schemas in `packages/sdk`, and `docs/llm/last-delta.md`.

## Do not

- Write controllers, Prisma models, or Zod schemas by hand when the command exists
- Put domain files under `contexts/` — the generator writes `context/`
- Import Express or Prisma from domain modules

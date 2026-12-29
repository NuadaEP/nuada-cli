---
name: nuada-web
description: Generate web pages, components, and React context with Nuada. Use when apps/web exists.
---

# nuada-web

Requires `apps/web`. Always pass `--web`.

## Map

| Request | Command |
| --- | --- |
| Page | `nuada make:page --web <name>` |
| Component | `nuada make:component --web <name>` |
| Context API | `nuada make:context --web <name> [field:type ...]` |

## After the command

Confirm files under `apps/web/src/` and tests under `apps/web/test/`. Next.js pages land in `apps/web/src/app/`. React/Vite pages land in `apps/web/src/pages/`.

## Do not

- Create the page or component by hand
- Omit `--web` when both web and mobile exist

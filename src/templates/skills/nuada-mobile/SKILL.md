---
name: nuada-mobile
description: Generate Expo mobile pages, components, and React context with Nuada. Use when apps/mobile exists.
---

# nuada-mobile

Requires `apps/mobile`. Always pass `--mobile`.

## Map

| Request | Command |
| --- | --- |
| Screen | `nuada make:page --mobile <name>` |
| Component | `nuada make:component --mobile <name>` |
| Context API | `nuada make:context --mobile <name> [field:type ...]` |

## After the command

Confirm files under `apps/mobile/src/` and tests under `apps/mobile/test/`. Styling is NativeWind.

## Do not

- Create the screen or component by hand
- Omit `--mobile` when both web and mobile exist

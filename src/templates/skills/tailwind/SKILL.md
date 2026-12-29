---
name: tailwind
description: Style Nuada web UI. Use when apps/web exists and the change is layout or visual design.
---

# tailwind

Web apps use **Tailwind CSS v3** (`apps/web/tailwind.config.ts`, `apps/web/src/globals.css`, PostCSS). Shared theme tokens and layout shells live in `packages/ui` (`nuadaStyles`, `NuadaPage`, `NuadaCard`, `tailwind-preset.cjs`).

Generate pages and components with `nuada make:page --web` and `nuada make:component --web` before editing styles. Reuse `NuadaPage` / `NuadaCard` instead of unstyled `<main>` markup.
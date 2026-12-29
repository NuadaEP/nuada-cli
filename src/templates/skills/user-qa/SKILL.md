---
name: user-qa
description: Run a user-facing QA pass on a Nuada app. Use before calling a feature done.
---

# user-qa

Checklist:

1. The flow matches `nuada.config.json` (slice, protocol, auth).
2. API: public routes use `@Public()`; private routes reject missing JWT.
3. Web/mobile: list, detail, and form pages load sample data through the SDK.
4. Validation errors come from Zod schemas in `packages/sdk`.
5. Parallel tests exist for every generated artifact.
6. `pnpm test` and `pnpm build` pass.
7. Empty, error, and unauthorized states are visible.

Report what you exercised and what failed. Do not mark QA done from a single screenshot.

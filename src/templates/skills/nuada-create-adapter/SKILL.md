---
name: nuada-create-adapter
description: Create a Nuada outbound adapter. Use when the request is mail, storage, payment, or another infrastructure port.
---

# nuada-create-adapter

```shell
nuada make:adapter <name> --yes --context <bounded-context>|shared
```

## Typical diff

The command writes `infra/adapters/<name>.adapter.ts` in the chosen context, or `apps/api/src/shared/adapters/` for `shared`.

## Do not

- Write the adapter by hand when `make:adapter` exists
- Import the adapter from a domain module
- Place adapters outside `infra/adapters` or `shared/adapters`

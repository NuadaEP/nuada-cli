---
name: nuada-new
description: Create a Nuada monorepo with nuada new. Use when nuada.config.json does not exist yet.
---

# nuada-new

Use this skill only when `nuada.config.json` is missing.

## Command

```shell
nuada new <project-name> --yes --full
```

Slice flags: `--full`, `--api-only`, `--web-only`, `--mobile-only`, `--api-web`, `--api-mobile`, `--mobile-web`. No slice flag equals `--full`.

Web: `--next` (default) or `--react`. Database, protocol, auth, and RSA flags belong on API slices. `--yes` leaves RSA off unless you pass `--rsa`.

If the user already answered, pass those answers as flags. Do not start the interactive prompt.

## After the command

1. `cd <project-name>`
2. Read `nuada.config.json`
3. Confirm the slice folders exist
4. Run later `make:*` commands from the project root

## Do not

- Scaffold the monorepo by hand
- Mix `--next` and `--react`
- Pass `--database` or `--auth` on a slice without API

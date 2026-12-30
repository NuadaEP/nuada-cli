# Nuada commands

Use non-interactive flags. Read `nuada.config.json` before choosing a command. Do not run `nuada generate`.

## Project

```shell
nuada new <project-name> --yes [--full|--api-only|--web-only|--mobile-only|--api-web|--api-mobile|--mobile-web] [--next|--react] [--database postgresql|mysql|sqlite|sqlserver|mongodb|cockroachdb] [--protocol rest|graphql] [--auth jwt|oauth|none] [--oauth:<strategy>] [--ttl <minutes>] [--http fetch|axios] [--rsa|--no-rsa]
```

No slice flag means `--full`. Default web framework is Next.js (`--next`). Default database is PostgreSQL. Default protocol is REST. Default auth is JWT. Default RSA is off.

## API (`apps/api`)

```shell
nuada make:authentication --jwt
nuada make:authentication --oauth:google --oauth:github
nuada make:controller <context> <name> [--public]
nuada make:model <context> <name> <field:type> [...] [--aggregate]
nuada make:scaffold <context> <name> <field:type> [...]
nuada make:validator <name> <field:type> [...]
nuada make:http [--fetch|--axios]
nuada make:multer --yes --cardinality single|array --mime pdf,jpg,png,xml,json,svg,all [--max-size 5mb]
nuada make:adapter <name> --yes --context <bounded-context>|shared
```

Field types: `string`, `number`, `boolean`, `date`, `uuid`, `json`, `relation=<model>`.

Canonical API path: `apps/api/src/context/<context>/`. Tests: `apps/api/test/context/<context>/`.

## Web (`apps/web`)

```shell
nuada make:page --web <name>
nuada make:component --web <name>
nuada make:context --web <name> [field:type ...] [--type ExistingType]
```

## Mobile (`apps/mobile`)

```shell
nuada make:page --mobile <name>
nuada make:component --mobile <name>
nuada make:context --mobile <name> [field:type ...] [--type ExistingType]
```

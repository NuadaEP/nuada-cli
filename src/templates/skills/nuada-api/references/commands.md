# API commands

```shell
nuada make:authentication [--jwt] [--oauth:<strategy>]
nuada make:controller <context> <name> [--public]
nuada make:model <context> <name> <field:type> [...] [--aggregate]
nuada make:scaffold <context> <name> <field:type> [...]
nuada make:validator <name> <field:type> [...]
nuada make:http [--fetch|--axios]
nuada make:multer --yes --cardinality single|array --mime pdf,jpg,png,xml,json,svg,all [--max-size 5mb]
nuada make:adapter <name> --yes --context <bounded-context>|shared
```

Without `@Public()`, endpoints are private. Domain path: `apps/api/src/context/`.

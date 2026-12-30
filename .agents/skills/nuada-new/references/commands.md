# nuada new

```shell
nuada new <project-name> --yes [--full|--api-only|--web-only|--mobile-only|--api-web|--api-mobile|--mobile-web] [--next|--react] [--database postgresql|mysql|sqlite|sqlserver|mongodb|cockroachdb] [--protocol rest|graphql] [--auth jwt|oauth|none] [--oauth:<strategy>] [--ttl <minutes>] [--http fetch|axios] [--rsa|--no-rsa]
```

Defaults with `--yes`: slice `full`, web `next`, database `postgresql`, protocol `rest`, auth `jwt`, ttl `60`, http `fetch`, rsa `false`.

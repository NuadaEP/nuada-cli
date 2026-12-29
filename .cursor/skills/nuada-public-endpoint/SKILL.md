---
name: nuada-public-endpoint
description: Expose a public Nuada endpoint. Use when a route must skip authentication.
---

# nuada-public-endpoint

```shell
nuada make:controller <context> <name> --public
```

## Typical diff

The controller method gets `@Public()`. Without that decorator the endpoint stays private.

## Do not

- Remove auth middleware to make one route public
- Mark a route public in the client only
- Put `@Public()` on a domain class

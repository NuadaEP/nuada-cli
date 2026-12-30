const COMMAND_HELP: Record<string, string[]> = {
  generate: [
    'Usage: nuada generate',
    '',
    'Ask what you want to create, then run the matching recipe or make command.',
    'Humans can use this menu. Scripts and LLMs should call recipe:* or make:* with flags.',
    'Flags: --dry-run',
  ],
  new: [
    'Usage: nuada new <project-name> [flags]',
    '',
    'Create a Nuada monorepo.',
    '',
    'Flags:',
    '  --yes                         Skip prompts and use defaults',
    '  --full                        API, web, and mobile (default)',
    '  --api-only | --web-only | --mobile-only',
    '  --api-web | --api-mobile | --mobile-web',
    '  --next | --react              Web framework (default: next)',
    '  --database postgresql|mysql|sqlite|sqlserver|mongodb|cockroachdb',
    '  --protocol rest|graphql',
    '  --auth jwt|oauth|none',
    '  --oauth:<strategy>',
    '  --ttl <minutes>',
    '  --http fetch|axios',
    '  --rsa | --no-rsa              RSA JWT keys (default: no)',
  ],
  'make:adapter': [
    'Usage: nuada make:adapter <name> [--yes] [--context <bounded-context>|shared]',
    '',
    'Generate an outbound adapter under apps/api/src/context/.../infra/adapters or apps/api/src/shared/adapters.',
    'Without --context, choose from existing bounded contexts plus shared.',
  ],
  'make:authentication': [
    'Usage: nuada make:authentication [--jwt|--oauth:<strategy>|--none]',
    '',
    'Generate authentication adapters, middleware, and @Public().',
  ],
  'make:auth': [
    'Usage: nuada make:auth [--jwt|--oauth:<strategy>|--none]',
    '',
    'Alias of make:authentication.',
  ],
  'make:controller': [
    'Usage: nuada make:controller <context> <name> [--public]',
    '',
    'Generate an Express controller in apps/api/src/context.',
  ],
  'make:model': [
    'Usage: nuada make:model <context> <name> <field:type> [...] [--aggregate]',
    '',
    'Generate a Prisma model, domain entity or aggregate, mapper, and repository.',
    'Flags: --aggregate  --dry-run  --json',
  ],
  'make:scaffold': [
    'Usage: nuada make:scaffold <context> <name> <field:type> [...]',
    '',
    'Generate a full context module with model, Zod HTTP validators, SDK schema, API, and optional pages.',
    'Flags: --dry-run  --json',
  ],
  'recipe:crud': [
    'Usage: nuada recipe:crud <context> <name> <field:type> [...] [--dry-run] [--json]',
    '',
    'Generate CRUD artifacts by wrapping make:scaffold.',
  ],
  'recipe:auth': [
    'Usage: nuada recipe:auth [--dry-run] [--json]',
    '',
    'Generate JWT authentication by wrapping make:authentication --jwt.',
  ],
  'recipe:upload': [
    'Usage: nuada recipe:upload [--dry-run] [--json]',
    '',
    'Generate upload middleware by wrapping make:multer with defaults.',
  ],
  'make:validator': [
    'Usage: nuada make:validator <name> <field:type> [...]',
    '',
    'Generate Zod schemas and types in packages/sdk.',
  ],
  'make:http': [
    'Usage: nuada make:http [--fetch|--axios]',
    '',
    'Generate the SDK HTTP client.',
  ],
  'make:multer': [
    'Usage: nuada make:multer [--yes] [--cardinality single|array] [--mime pdf,jpg,png,xml,json,svg,all] [--max-size 5mb]',
    '',
    'Generate upload middleware configuration.',
  ],
  'make:page': [
    'Usage: nuada make:page [--web|--mobile] <name>',
    '',
    'Generate a web or mobile page.',
  ],
  'make:component': [
    'Usage: nuada make:component [--web|--mobile] <name>',
    '',
    'Generate a web or mobile component.',
  ],
  'make:context': [
    'Usage: nuada make:context [--web|--mobile] <name> [field:type ...] [--type ExistingType]',
    '',
    'Generate a React Context API module for web or mobile.',
  ],
};

export function commandArgsFromArgv(
  argv: string[] | NodeJS.Process | ArrayLike<string>,
): string[] {
  const raw = Array.isArray(argv) ? [...argv] : Array.from(argv as ArrayLike<string>);
  const filtered = raw.filter((argument) => argument !== '--compiled-build');
  if (filtered.length >= 1 && /(^|[\\/])node(\.exe)?$/.test(filtered[0] ?? '')) {
    return filtered.slice(2);
  }
  return filtered;
}

function wantsHelp(args: string[]): boolean {
  return args.includes('--help') || args.includes('-h');
}

function helpTopic(args: string[]): string | undefined {
  const positional = args.filter(
    (argument) =>
      argument !== '--help' && argument !== '-h' && !argument.startsWith('-'),
  );
  if (positional[0] === 'help') {
    return positional[1];
  }
  return positional[0];
}

export function maybePrintCommandHelp(args: string[]): boolean {
  const topic = helpTopic(args);
  const askedHelp = wantsHelp(args) || args[0] === 'help';
  if (!askedHelp || !topic) {
    return false;
  }

  const lines = COMMAND_HELP[topic];
  if (!lines) {
    return false;
  }

  for (const line of lines) {
    console.log(line);
  }
  return true;
}

export interface FrontendCliArgs {
  name?: string;
  fields: string[];
  options: Record<string, unknown>;
}

const BOOLEAN_FLAGS = new Set(['web', 'mobile', 'yes', 'y']);

function stripDashes(token: string): string {
  return token.replace(/^--/, '');
}

export function readFrontendCliArgs(raw: string[]): FrontendCliArgs {
  const commandIndex = raw.findIndex(
    (token) =>
      token === 'make:component' || token === 'make:page' || token === 'make:context',
  );
  const tokens = commandIndex >= 0 ? raw.slice(commandIndex + 1) : raw;
  const options: Record<string, unknown> = {};
  const positionals: string[] = [];

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (!token) {
      continue;
    }

    if (token.startsWith('--')) {
      const body = stripDashes(token);
      const eq = body.indexOf('=');
      if (eq >= 0) {
        options[body.slice(0, eq)] = body.slice(eq + 1);
        continue;
      }

      if (BOOLEAN_FLAGS.has(body)) {
        options[body] = true;
        continue;
      }

      const next = tokens[index + 1];
      if (next && !next.startsWith('--')) {
        options[body] = next;
        index += 1;
      } else {
        options[body] = true;
      }
      continue;
    }

    positionals.push(token);
  }

  return {
    name: positionals[0],
    fields: positionals.slice(1),
    options,
  };
}

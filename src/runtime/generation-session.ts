export interface GenerationSession {
  dryRun: boolean;
  json: boolean;
  command: string;
  success: boolean;
  message: string;
  files: string[];
  diffs: Array<{ path: string; status: string; diff: string }>;
}

const SESSION_FLAGS = new Set(['--dry-run', '--json']);

let session: GenerationSession = emptySession();

function emptySession(): GenerationSession {
  return {
    dryRun: false,
    json: false,
    command: '',
    success: true,
    message: '',
    files: [],
    diffs: [],
  };
}

export function resetGenerationSession(): void {
  session = emptySession();
}

export function getGenerationSession(): GenerationSession {
  return session;
}

export function beginGenerationSession(args: string[]): GenerationSession {
  session = {
    ...emptySession(),
    dryRun: args.includes('--dry-run'),
    json: args.includes('--json'),
    command: args.find((argument) => !argument.startsWith('-')) ?? '',
  };
  return session;
}

export function stripSessionFlags(args: string[]): string[] {
  return args.filter((argument) => !SESSION_FLAGS.has(argument));
}

export function recordCommandResult(success: boolean, message: string): void {
  session.success = success;
  session.message = message;
}

export function recordSessionFiles(
  files: string[],
  diffs: GenerationSession['diffs'] = [],
): void {
  session.files = files;
  session.diffs = diffs;
}

export function isMakeOrRecipeCommand(command: string): boolean {
  return (
    command.startsWith('make:') ||
    command.startsWith('recipe:') ||
    command === 'generate'
  );
}

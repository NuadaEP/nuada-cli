import { build } from 'gluegun';

import { commandArgsFromArgv, maybePrintCommandHelp } from './runtime/help';

async function run(argv: string[] | NodeJS.Process): Promise<unknown> {
  if (maybePrintCommandHelp(commandArgsFromArgv(argv))) {
    return;
  }

  const cli = build()
    .brand('nuada')
    .src(__dirname)
    .plugins('./node_modules', { matching: 'nuada-*', hidden: true })
    .help()
    .version()
    .create();

  return cli.run(argv);
}

module.exports = { run };

if (require.main === module) {
  void run(process.argv);
}

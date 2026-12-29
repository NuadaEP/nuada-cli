import { build } from 'gluegun';

async function run(argv: string[] | NodeJS.Process): Promise<unknown> {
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

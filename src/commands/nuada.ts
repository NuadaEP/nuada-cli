import { type GluegunToolbox } from 'gluegun';

module.exports = {
  name: 'nuada',
  description: 'Generate and extend a Nuada monorepo',
  run: async (toolbox: GluegunToolbox) => {
    const { print } = toolbox;

    print.info('Nuada CLI 2.0.0');
    print.info('');
    print.info('Usage:');
    print.info('  nuada generate');
    print.info(
      '  nuada new <project-name> [--full|--api-only|--web-only|--mobile-only|--api-web|--api-mobile|--mobile-web] [--next|--react] [--yes]',
    );
    print.info('  nuada make:adapter <name> [--context <context>|shared]');
    print.info('  nuada make:authentication [--jwt]');
    print.info('  nuada make:controller <context> <name>');
    print.info('  nuada make:model <context> <name> <field:type> [--aggregate]');
    print.info('  nuada make:scaffold <context> <name> <field:type>');
    print.info('  nuada make:validator <name> <field:type>');
    print.info('  nuada make:http [--fetch|--axios]');
    print.info('  nuada make:multer');
    print.info('  nuada make:component [--web|--mobile] <name>');
    print.info('  nuada make:page [--web|--mobile] <name>');
    print.info(
      '  nuada make:context [--web|--mobile] <name> [field:type ...] [--type ExistingType]',
    );
    print.info('  nuada recipe:crud <context> <name> <field:type>');
    print.info('  nuada recipe:auth');
    print.info('  nuada recipe:upload');
    print.info('  make:* and recipe:* accept --dry-run and --json');
  },
};

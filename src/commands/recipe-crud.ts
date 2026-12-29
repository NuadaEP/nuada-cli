import { type GluegunToolbox } from 'gluegun';

const scaffold = require('./scaffold') as {
  run: (toolbox: GluegunToolbox) => Promise<unknown>;
};

module.exports = {
  name: 'recipe:crud',
  description: 'Generate CRUD artifacts with make:scaffold',
  run: scaffold.run,
};

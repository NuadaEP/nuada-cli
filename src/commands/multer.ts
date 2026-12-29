import { type GluegunToolbox } from 'gluegun';

import { generateMulter, MULTER_MIME_CHOICES, parseMaxSize } from '../generators/api';
import { gluegunAsk, wantsYes } from '../runtime/gluegun-ask';
import { reportProcessor } from '../runtime/command-result';
import { teach } from '../runtime/teach';

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value : undefined;
}

module.exports = {
  name: 'make:multer',
  description: 'Generate upload middleware configuration',
  run: async (toolbox: GluegunToolbox) => {
    const options = toolbox.parameters.options as Record<string, unknown>;
    const yes = wantsYes(options);
    const ask = yes ? undefined : gluegunAsk(toolbox);

    let cardinality: 'single' | 'array' =
      asString(options.cardinality) === 'array' ? 'array' : 'single';
    if (!asString(options.cardinality) && ask) {
      const answer = await ask({
        name: 'cardinality',
        message: 'Upload cardinality?',
        choices: ['single', 'array'],
        defaultValue: 'single',
      });
      cardinality = answer === 'array' ? 'array' : 'single';
    }

    let mime = asString(options.mime)
      ?.split(',')
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);
    if ((!mime || mime.length === 0) && ask) {
      const answer = await ask({
        name: 'mime',
        message: 'Allowed MIME types? Use comma-separated values.',
        defaultValue: 'all',
      });
      mime = answer
        .split(',')
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean);
    }
    mime = mime && mime.length > 0 ? mime : ['all'];

    const invalid = mime.filter(
      (item) => !(MULTER_MIME_CHOICES as readonly string[]).includes(item),
    );
    if (invalid.length > 0) {
      return reportProcessor(toolbox, {
        success: false,
        data: {
          message: teach(
            `Invalid MIME type: ${invalid.join(', ')}. Valid: ${MULTER_MIME_CHOICES.join(', ')}.`,
            'pass --mime with a supported type',
            'nuada make:multer --yes --cardinality single --mime pdf,png',
          ),
        },
      });
    }

    let maxSize = asString(options.maxSize ?? options['max-size']);
    if (!maxSize && ask) {
      maxSize = await ask({
        name: 'maxSize',
        message: 'Maximum file size? Leave empty for no limit. Example: 5mb',
        defaultValue: '',
      });
    }

    const generated = await generateMulter({
      options: {
        cardinality,
        mime,
        maxSizeBytes: parseMaxSize(maxSize),
      },
    });
    return reportProcessor(toolbox, generated);
  },
};

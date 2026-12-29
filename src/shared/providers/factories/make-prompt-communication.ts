import { type GluegunToolbox } from 'gluegun';

import { type Communicate } from '../../domain';
import { PromptCommunication } from '../implementations';

export function makeGetPromptCommunication(
  toolbox: GluegunToolbox,
): Communicate.Execute {
  return new PromptCommunication(toolbox);
}

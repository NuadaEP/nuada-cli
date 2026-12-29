import { type NuadaConfig } from '../config';

export type SkillKind = 'nuada' | 'vendor';

export interface SkillSource {
  name: string;
  kind: SkillKind;
  source: string;
  sourceType: 'github' | 'local';
  skillPath: string;
}

const NUADA = (name: string): SkillSource => ({
  name,
  kind: 'nuada',
  source: 'NuadaEP/nuada-cli',
  sourceType: 'local',
  skillPath: `templates/skills/${name}/SKILL.md`,
});

const VENDOR = (name: string, source: string, skillPath: string): SkillSource => ({
  name,
  kind: 'vendor',
  source,
  sourceType: 'github',
  skillPath,
});

const SUPERPOWERS = [
  'using-superpowers',
  'brainstorming',
  'diagnosing-superpowers',
  'dispatching-parallel-agents',
  'executing-plans',
  'finishing-a-development-branch',
  'receiving-code-review',
  'requesting-code-review',
  'subagent-driven-development',
  'systematic-debugging',
  'test-driven-development',
  'using-git-worktrees',
  'verification-before-completion',
  'writing-plans',
  'writing-skills',
] as const;

export const GLOBAL_SKILLS: SkillSource[] = [
  NUADA('nuada-cli'),
  NUADA('nuada-new'),
  VENDOR('grill-me', 'mattpocock/skills', 'skills/productivity/grill-me/SKILL.md'),
  VENDOR(
    'tlc-spec-driven',
    'tech-leads-club/agent-skills',
    'packages/skills-catalog/skills/(development)/tlc-spec-driven/SKILL.md',
  ),
  ...SUPERPOWERS.map((name) =>
    VENDOR(name, 'obra/superpowers', `skills/${name}/SKILL.md`),
  ),
  VENDOR(
    'code-review-and-quality',
    'addyosmani/agent-skills',
    'skills/code-review-and-quality/SKILL.md',
  ),
  VENDOR(
    'security-audit',
    'cloudflare/security-audit-skill',
    'skills/security-audit/SKILL.md',
  ),
  VENDOR('caveman', 'JuliusBrussee/caveman', 'skills/caveman/SKILL.md'),
  NUADA('adr-setup'),
  VENDOR(
    'create-adr',
    'tech-leads-club/agent-skills',
    'packages/skills-catalog/skills/(creation)/create-adr/SKILL.md',
  ),
  NUADA('user-qa'),
];

export function skillsForConfig(config: NuadaConfig): SkillSource[] {
  const skills = [...GLOBAL_SKILLS];

  if (config.apps.api) {
    skills.push(
      NUADA('nuada-api'),
      NUADA('nuada-add-field'),
      NUADA('nuada-create-adapter'),
      NUADA('nuada-public-endpoint'),
      NUADA('express-api'),
      VENDOR('prisma-cli', 'prisma/skills', 'prisma-cli/SKILL.md'),
      VENDOR('prisma-client-api', 'prisma/skills', 'prisma-client-api/SKILL.md'),
      VENDOR(
        'prisma-database-setup',
        'prisma/skills',
        'prisma-database-setup/SKILL.md',
      ),
    );

    if (config.database === 'postgresql') {
      skills.push(
        VENDOR('prisma-postgres', 'prisma/skills', 'prisma-postgres/SKILL.md'),
        NUADA('postgresql'),
      );
    }
  }

  if (config.apps.web) {
    skills.push(
      NUADA('nuada-web'),
      VENDOR(
        'react-best-practices',
        'vercel-labs/agent-skills',
        'skills/react-best-practices/SKILL.md',
      ),
      VENDOR('frontend-design', 'anthropics/skills', 'skills/frontend-design/SKILL.md'),
      NUADA('tailwind'),
      VENDOR('shadcn', 'shadcn/ui', 'skills/shadcn/SKILL.md'),
    );

    if (config.webFramework !== 'react') {
      skills.push(NUADA('nextjs'));
    }
  }

  if (config.apps.mobile) {
    skills.push(
      NUADA('nuada-mobile'),
      VENDOR(
        'react-native-skills',
        'vercel-labs/agent-skills',
        'skills/react-native-skills/SKILL.md',
      ),
      VENDOR(
        'expo-dev-client',
        'expo/skills',
        'plugins/expo/skills/expo-dev-client/SKILL.md',
      ),
      NUADA('expo-tailwind-setup'),
    );

    if (!config.apps.web) {
      skills.push(
        VENDOR(
          'frontend-design',
          'anthropics/skills',
          'skills/frontend-design/SKILL.md',
        ),
      );
    }
  }

  const seen = new Set<string>();
  return skills.filter((skill) => {
    if (seen.has(skill.name)) {
      return false;
    }
    seen.add(skill.name);
    return true;
  });
}

export const CLI_COMMAND_SKILLS: SkillSource[] = [
  NUADA('nuada-cli'),
  NUADA('nuada-new'),
  NUADA('nuada-api'),
  NUADA('nuada-web'),
  NUADA('nuada-mobile'),
  NUADA('nuada-add-field'),
  NUADA('nuada-create-adapter'),
  NUADA('nuada-public-endpoint'),
];

import { PROFILE_FIELDS } from '@agent-app/contracts';
import type { ProviderMetadata } from 'ai';
import type { ProfileDocument } from '../../profile/profile.schema';
import { filesIn } from '../../profile/profile.utils';

// The second system message: rebuilt every turn, so a profile edit applies on
// the next turn. Each answer goes under its question; a file by its name.
export function profileSystemMessage(profile: ProfileDocument): string {
  const fileNames = filesIn(profile.answers).map(
    ([key, file]) => [key, file.originalName] as const,
  );

  const shown = { ...profile.answers, ...Object.fromEntries(fileNames) };

  const answers = Object.fromEntries(
    PROFILE_FIELDS.filter((field) => field.key in shown).map((field) => [
      field.label,
      shown[field.key],
    ]),
  );

  return `<profile>\n${JSON.stringify(answers)}\n</profile>`;
}

// The thinking blocks Anthropic left out of a request because they were bound
// to an earlier prompt, tool list or history, and why.
export function droppedThinking(metadata: ProviderMetadata | undefined): {
  blocks: number;
  reasons: string[];
} {
  const transformations = metadata?.anthropic?.inputTransformations;
  if (!Array.isArray(transformations)) return { blocks: 0, reasons: [] };

  const reasons = transformations.flatMap((entry) =>
    typeof entry === 'object' &&
    entry !== null &&
    !Array.isArray(entry) &&
    entry.type === 'thinking_dropped' &&
    typeof entry.reason === 'string'
      ? [entry.reason]
      : [],
  );

  return { blocks: reasons.length, reasons: [...new Set(reasons)] };
}

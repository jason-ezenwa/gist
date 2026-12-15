import { genreLabel, recapStyleLabel } from '@gist/contracts';
import type { ProviderMetadata } from 'ai';
import type { Profile } from '../../profile/profile.schema';

// The third system message: rebuilt every turn, so a preference edited on
// the You page applies on the next turn. Only enum labels reach the model.
export function profileSystemMessage({
  genres,
  recapStyle,
}: Pick<Profile, 'genres' | 'recapStyle'>): string {
  const preferences = {
    'Genres they have been reading': genres.map(genreLabel),
    'Recap style': recapStyleLabel(recapStyle),
  };

  return `<reading-preferences>\n${JSON.stringify(preferences)}\n</reading-preferences>`;
}

// Rebuilt every turn, so a chapter finished since shows on the next turn.
export function chatSystemMessage({
  bookTitle,
  chapterName,
  furthestChapterName,
}: {
  bookTitle: string;
  chapterName: string;
  furthestChapterName: string;
}): string {
  const chat = {
    Book: bookTitle,
    "This chat's chapter": chapterName,
    'Furthest chapter the reader has finished': furthestChapterName,
  };

  return `<chat>\n${JSON.stringify(chat)}\n</chat>`;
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

import {
  recapOutputSchema,
  recapStyleLabel,
  type ChapterRecapSummary,
  type RecapOutput,
  type RecapResponse,
  type RecapTextMessage,
} from '@gist/contracts';
import type { Recap } from './recap.schema';
import type { RecapInput } from './recaps.types';

// The cast is written in the same reply as the messages, so these rules
// can't be in the schema the model sees.
const writtenRecapSchema = recapOutputSchema.superRefine((recap, context) => {
  const cast = new Set(recap.cast);

  if (cast.size !== recap.cast.length) {
    context.addIssue({
      code: 'custom',
      path: ['cast'],
      message: 'Names repeat',
    });
  }

  if (new Set(recap.preview).size !== recap.preview.length) {
    context.addIssue({
      code: 'custom',
      path: ['preview'],
      message: 'Lines repeat',
    });
  }

  recap.messages.forEach((message, index) => {
    if (!cast.has(message.from)) {
      context.addIssue({
        code: 'custom',
        path: ['messages', index, 'from'],
        message: 'Not in the cast',
      });
    }
  });

  recap.preview.forEach((index, at) => {
    if (recap.messages[index]?.kind !== 'text') {
      context.addIssue({
        code: 'custom',
        path: ['preview', at],
        message: 'Not a text message',
      });
    }
  });
});

// The recap call's answer, or null when it breaks a rule.
export function parseWrittenRecap(value: unknown): RecapOutput | null {
  const parsed = writtenRecapSchema.safeParse(value);

  return parsed.success ? parsed.data : null;
}

// Names from the book's earlier recaps, so a character keeps one name.
export function castSoFar(
  recaps: { position: number; cast: string[] }[],
): string[] {
  const names = [...recaps]
    .sort((a, b) => a.position - b.position)
    .flatMap((recap) => recap.cast);

  return [...new Set(names)];
}

export function previewMessages(
  recap: Pick<RecapOutput, 'messages' | 'preview'>,
): RecapTextMessage[] {
  return recap.preview.flatMap((index) => {
    const message = recap.messages[index];
    return message?.kind === 'text' ? [message] : [];
  });
}

// The recap call's message: the reader's style, the names so far, the chapter.
export function recapPrompt({
  chapterText,
  castSoFar: cast,
  recapStyle,
}: RecapInput): string {
  return [
    `<recap-style>${recapStyleLabel(recapStyle)}</recap-style>`,
    `<cast-so-far>${JSON.stringify(cast)}</cast-so-far>`,
    `<chapter>\n${chapterText}\n</chapter>`,
  ].join('\n');
}

// The written recap; null while it is being written or after it failed.
export function readyOutput(
  recap: Pick<Recap, 'status' | 'cast' | 'messages' | 'preview'>,
): RecapOutput | null {
  const { status, cast, messages, preview } = recap;
  if (status !== 'ready' || !cast || !messages || !preview) return null;

  return { cast, messages, preview };
}

function pendingStatus(recap: Pick<Recap, 'status'>) {
  return recap.status === 'writing' ? 'writing' : 'failed';
}

export function toRecapResponse(recap: Recap): RecapResponse {
  const ready = readyOutput(recap);

  return ready
    ? { status: 'ready', ...ready }
    : { status: pendingStatus(recap) };
}

export function toRecapSummary(recap: Recap): ChapterRecapSummary {
  const ready = readyOutput(recap);
  if (!ready) return { status: pendingStatus(recap) };

  return { status: 'ready', cast: ready.cast, preview: previewMessages(ready) };
}

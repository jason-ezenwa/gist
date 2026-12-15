import { Injectable, Logger } from '@nestjs/common';
import type { ToolDisplayMetadata } from '@gist/contracts';
import { tool, type ToolSet } from 'ai';
import { z } from 'zod';
import { ReadingService } from '../../books/reading.service';
import { RecapsService } from '../../books/recaps/recaps.service';
import { previewMessages } from '../../books/recaps/recaps.utils';
import { errorName } from '../../common/error-name';
import type { ChatContext } from '../sessions.types';
import {
  NO_RECAP,
  NOT_READ_YET,
  positionInput,
  TOOL_FAILURE,
} from './agent.constants';

// Ids come from the session, never the model, which only gives a position.
// Every read is limited to chapters the reader has finished: no spoilers.
@Injectable()
export class AgentToolsFactory {
  private readonly logger = new Logger(AgentToolsFactory.name);

  constructor(
    private readonly readingService: ReadingService,
    private readonly recapsService: RecapsService,
  ) {}

  build(context: ChatContext): ToolSet {
    const { userId, bookId } = context;

    return {
      list_chapters: tool({
        description:
          'Lists the chapters the reader has finished, in reading order: position, marker, name, heading, part and word count. The reader says a chapter by its marker or name; read it by its position.',
        inputSchema: z.object({}),
        metadata: {
          icon: 'list',
          active: 'Looking through your chapters',
          done: 'Looked through your chapters',
          failed: "Couldn't look through your chapters",
        } satisfies ToolDisplayMetadata,
        execute: (_input, { abortSignal }) =>
          this.guarded(context, abortSignal, 'list_chapters', async () => {
            const chapters = await this.readingService.finishedChapters(
              userId,
              bookId,
            );

            this.logToolCall(context, 'list_chapters', true);

            return {
              chapters: chapters.map((chapter) => ({
                position: chapter.position,
                marker: chapter.marker,
                name: chapter.name,
                heading: chapter.heading,
                ...(chapter.part && { part: chapter.part }),
                wordCount: chapter.wordCount,
              })),
            };
          }),
      }),

      get_chapter: tool({
        description: 'Reads the full text of a chapter the reader has finished.',
        inputSchema: positionInput,
        metadata: {
          icon: 'book',
          active: 'Reading a chapter',
          done: 'Read a chapter',
          failed: "Couldn't read that chapter",
        } satisfies ToolDisplayMetadata,
        execute: ({ position }, { abortSignal }) =>
          this.guarded(context, abortSignal, 'get_chapter', async () => {
            const chapter = await this.readingService.finishedChapterAt(
              userId,
              bookId,
              position,
            );

            if (!chapter) return this.notReadYet(context, 'get_chapter');

            this.logToolCall(context, 'get_chapter', true);

            return {
              position: chapter.position,
              marker: chapter.marker,
              name: chapter.name,
              heading: chapter.heading,
              ...(chapter.part && { part: chapter.part }),
              text: chapter.text,
            };
          }),
      }),

      list_recaps: tool({
        description:
          'Lists the recaps of chapters the reader has finished, in reading order: position, chapter name, cast and preview lines.',
        inputSchema: z.object({}),
        metadata: {
          icon: 'list',
          active: 'Looking through your recaps',
          done: 'Looked through your recaps',
          failed: "Couldn't look through your recaps",
        } satisfies ToolDisplayMetadata,
        execute: (_input, { abortSignal }) =>
          this.guarded(context, abortSignal, 'list_recaps', async () => {
            const [recaps, chapters] = await Promise.all([
              this.recapsService.readyRecaps(userId, bookId),
              this.readingService.finishedChapters(userId, bookId),
            ]);

            const names = new Map(
              chapters.map((chapter) => [chapter.position, chapter.name]),
            );

            this.logToolCall(context, 'list_recaps', true);

            return {
              recaps: recaps.flatMap((recap) => {
                const name = names.get(recap.position);
                if (!name) return [];

                return [
                  {
                    position: recap.position,
                    name,
                    cast: recap.cast,
                    preview: previewMessages(recap).map(({ from, text }) => `${from}: ${text}`),
                  },
                ];
              }),
            };
          }),
      }),

      get_recap: tool({
        description:
          'Reads the recap of a chapter the reader has finished: a group chat between its cast.',
        inputSchema: positionInput,
        metadata: {
          icon: 'chat',
          active: 'Reading a recap',
          done: 'Read a recap',
          failed: "Couldn't read that recap",
        } satisfies ToolDisplayMetadata,
        execute: ({ position }, { abortSignal }) =>
          this.guarded(context, abortSignal, 'get_recap', async () => {
            const [chapter, recap] = await Promise.all([
              this.readingService.finishedChapterAt(userId, bookId, position),
              this.recapsService.readyRecapAt(userId, bookId, position),
            ]);

            if (!chapter) return this.notReadYet(context, 'get_recap');

            if (!recap) {
              this.logToolCall(context, 'get_recap', false, {
                reason: 'no-recap',
              });

              return NO_RECAP;
            }

            this.logToolCall(context, 'get_recap', true);

            return { cast: recap.cast, messages: recap.messages };
          }),
      }),
    };
  }

  private notReadYet(context: ChatContext, toolName: string) {
    this.logToolCall(context, toolName, false, { reason: NOT_READ_YET.reason });

    return NOT_READ_YET;
  }

  // A throwing tool answers with a fixed failure, so no internal error text
  // reaches the model, history or browser. After a stop it does nothing.
  private async guarded<T>(
    context: ChatContext,
    abortSignal: AbortSignal | undefined,
    toolName: string,
    run: () => Promise<T>,
  ): Promise<T | typeof TOOL_FAILURE> {
    if (abortSignal?.aborted) {
      this.logToolCall(context, toolName, false, { reason: 'turn-stopped' });
      return TOOL_FAILURE;
    }

    try {
      return await run();
    } catch (error) {
      this.logToolCall(context, toolName, false, {
        reason: 'tool-failed',
        error: errorName(error),
      });

      return TOOL_FAILURE;
    }
  }

  private logToolCall(
    { userId, sessionId, bookId }: ChatContext,
    toolName: string,
    ok: boolean,
    extra: Record<string, unknown> = {},
  ): void {
    this.logger.log('Agent tool called', {
      userId,
      sessionId,
      bookId,
      tool: toolName,
      ok,
      ...extra,
    });
  }
}

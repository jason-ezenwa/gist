import { Inject, Injectable, Logger } from '@nestjs/common';
import type { AnthropicProvider } from '@ai-sdk/anthropic';
import {
  bookAnalysisSchema,
  bookEntriesSchema,
  type BookAnalysis,
  type BookEntries,
  type LabelPiecesInput,
} from '@gist/contracts';
import { generateText, Output } from 'ai';
import type { z } from 'zod';
import { ANTHROPIC } from '../../ai/ai.constants';
import { errorName } from '../../common/error-name';
import {
  ANALYSIS_ATTEMPTS,
  ANALYSIS_MAX_OUTPUT_TOKENS,
  FIND_ENTRIES_PROMPT,
  INDEXING_MODEL,
  LABEL_PIECES_PROMPT,
} from './analysis.constants';
import type {
  AnalysisCheck,
  AnalysisResult,
  AnalysisStep,
} from './analysis.types';
import { checkAnalysis, checkEntries } from './analysis.utils';

// The only code that calls the AI about a book. The AI sees openings and
// page lines, never the whole book, and never rewrites text.
@Injectable()
export class AnalysisService {
  private readonly logger = new Logger(AnalysisService.name);

  constructor(
    @Inject(ANTHROPIC) private readonly anthropic: AnthropicProvider,
  ) {}

  labelPieces(input: LabelPiecesInput): Promise<AnalysisResult<BookAnalysis>> {
    return this.ask(
      'label-pieces',
      bookAnalysisSchema,
      LABEL_PIECES_PROMPT,
      JSON.stringify(input),
      (analysis) => checkAnalysis(analysis, input.pieces.length),
    );
  }

  // For a PDF without bookmarks: `pagesText` tags every line with its real page.
  async askAiForEntries(
    pagesText: string,
    numPages: number,
  ): Promise<AnalysisResult<BookEntries['entries']>> {
    const result = await this.ask(
      'find-entries',
      bookEntriesSchema,
      FIND_ENTRIES_PROMPT,
      pagesText,
      ({ entries }) => (checkEntries(entries, numPages) ? 'ok' : 'invalid'),
    );

    return result.ok ? { ok: true, value: result.value.entries } : result;
  }

  private async ask<Schema extends z.ZodType<object>>(
    step: AnalysisStep,
    schema: Schema,
    system: string,
    prompt: string,
    check: (value: z.output<Schema>) => AnalysisCheck,
  ): Promise<AnalysisResult<z.output<Schema>>> {
    let outcome: AnalysisCheck = 'invalid';

    for (let attempt = 1; attempt <= ANALYSIS_ATTEMPTS; attempt += 1) {
      try {
        const result = await generateText({
          model: this.anthropic(INDEXING_MODEL),
          output: Output.object({ schema }),
          system,
          prompt,
          maxOutputTokens: ANALYSIS_MAX_OUTPUT_TOKENS,
          // Retries are this loop's, so a failed check gets one too.
          maxRetries: 0,
        });

        const output = result.output as z.output<Schema>;
        outcome = check(output);
        if (outcome === 'ok') return { ok: true, value: output };

        this.logger.warn('Book analysis answer failed its check', {
          step,
          attempt,
          outcome,
        });
      } catch (error) {
        outcome = 'invalid';

        this.logger.warn('Book analysis call failed', {
          step,
          attempt,
          error: errorName(error),
        });
      }
    }

    return {
      ok: false,
      reason: outcome === 'no-chapters' ? 'no-chapters' : 'failed',
    };
  }
}

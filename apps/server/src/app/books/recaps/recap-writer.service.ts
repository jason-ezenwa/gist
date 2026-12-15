import { Inject, Injectable, Logger } from '@nestjs/common';
import type { AnthropicProvider } from '@ai-sdk/anthropic';
import { recapOutputSchema } from '@gist/contracts';
import {
  generateText,
  NoObjectGeneratedError,
  Output,
  type LanguageModelUsage,
} from 'ai';
import { ANTHROPIC } from '../../ai/ai.constants';
import { errorName } from '../../common/error-name';
import { AGENT_MODEL } from '../../sessions/agent/agent.constants';
import {
  RECAP_ATTEMPTS,
  RECAP_MAX_OUTPUT_TOKENS,
  RECAP_PROMPT,
} from './recaps.constants';
import type {
  RecapInput,
  RecapLogContext,
  RecapUsage,
  WrittenRecap,
} from './recaps.types';
import { parseWrittenRecap, recapPrompt } from './recaps.utils';

function addUsage(total: RecapUsage, usage: LanguageModelUsage | undefined) {
  total.inputTokens += usage?.inputTokens ?? 0;
  total.outputTokens += usage?.outputTokens ?? 0;
}

// One structured call per attempt. Logs carry counts only, never the
// chapter or the recap.
@Injectable()
export class RecapWriterService {
  private readonly logger = new Logger(RecapWriterService.name);

  constructor(
    @Inject(ANTHROPIC) private readonly anthropic: AnthropicProvider,
  ) {}

  async write(
    input: RecapInput,
    context: RecapLogContext,
  ): Promise<WrittenRecap> {
    const usage: RecapUsage = { inputTokens: 0, outputTokens: 0 };
    let attempt = 0;

    while (attempt < RECAP_ATTEMPTS) {
      attempt += 1;

      try {
        const result = await generateText({
          model: this.anthropic(AGENT_MODEL),
          output: Output.object({ schema: recapOutputSchema }),
          system: RECAP_PROMPT,
          prompt: recapPrompt(input),
          maxOutputTokens: RECAP_MAX_OUTPUT_TOKENS,
          // Retries are this loop's, so a broken answer gets one too.
          maxRetries: 0,
        });

        addUsage(usage, result.usage);

        const recap = parseWrittenRecap(result.output);
        if (recap) return { ok: true, recap, attempt, usage };

        this.logger.warn('Recap answer failed its check', {
          ...context,
          attempt,
          inputTokens: result.usage.inputTokens ?? 0,
          outputTokens: result.usage.outputTokens ?? 0,
        });
      } catch (error) {
        // An answer that missed the schema was still paid for.
        const spent = NoObjectGeneratedError.isInstance(error)
          ? error.usage
          : undefined;

        addUsage(usage, spent);

        this.logger.warn('Recap call failed', {
          ...context,
          attempt,
          error: errorName(error),
          inputTokens: spent?.inputTokens ?? 0,
          outputTokens: spent?.outputTokens ?? 0,
        });
      }
    }

    return { ok: false, attempt, usage };
  }
}

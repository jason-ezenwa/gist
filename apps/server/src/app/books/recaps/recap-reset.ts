import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { RecapsService } from './recaps.service';

// A restart kills every recap being written, so each shows "Try again".
@Injectable()
export class RecapReset implements OnApplicationBootstrap {
  private readonly logger = new Logger(RecapReset.name);

  constructor(private readonly recapsService: RecapsService) {}

  async onApplicationBootstrap(): Promise<void> {
    const failed = await this.recapsService.failWriting();

    for (const context of failed) {
      this.logger.warn('Recap being written marked failed', context);
    }
  }
}

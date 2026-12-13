import { Module } from '@nestjs/common';
import { AiModule } from '../../ai/ai.module';
import { AnalysisService } from './analysis.service';

@Module({
  imports: [AiModule],
  providers: [AnalysisService],
  exports: [AnalysisService],
})
export class AnalysisModule {}

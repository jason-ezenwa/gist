import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AiModule } from '../../ai/ai.module';
import { ProfileModule } from '../../profile/profile.module';
import { ReadingModule } from '../reading.module';
import { RecapReset } from './recap-reset';
import { RecapWriterService } from './recap-writer.service';
import { Recap, RecapSchema } from './recap.schema';
import { RecapsService } from './recaps.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Recap.name, schema: RecapSchema }]),
    AiModule,
    ProfileModule,
    ReadingModule,
  ],
  providers: [RecapsService, RecapWriterService, RecapReset],
  exports: [RecapsService],
})
export class RecapsModule {}

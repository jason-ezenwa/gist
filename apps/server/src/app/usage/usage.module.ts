import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProfileGateModule } from '../profile/profile-gate.module';
import { MonthlyUsage, MonthlyUsageSchema } from './monthly-usage.schema';
import { UsageController } from './usage.controller';
import { UsageService } from './usage.service';

// Below books and sessions: both count against it, and it imports neither.
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MonthlyUsage.name, schema: MonthlyUsageSchema },
    ]),
    ProfileGateModule,
  ],
  controllers: [UsageController],
  providers: [UsageService],
  exports: [UsageService],
})
export class UsageModule {}

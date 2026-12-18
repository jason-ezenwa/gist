import { Controller, Get, UseGuards } from '@nestjs/common';
import type { UsageResponse } from '@gist/contracts';
import type { SessionUser } from '../common/common.types';
import { CurrentUser } from '../common/current-user.decorator';
import { RequireProfileGuard } from '../profile/require-profile.guard';
import { UsageService } from './usage.service';

@Controller('usage')
@UseGuards(RequireProfileGuard)
export class UsageController {
  constructor(private readonly usageService: UsageService) {}

  @Get()
  async get(@CurrentUser() user: SessionUser): Promise<UsageResponse> {
    return this.usageService.usage(user.id);
  }
}

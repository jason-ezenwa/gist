import { SESSION_LIMITS, type ListSessionsQuery } from '@gist/contracts';
import { Type } from 'class-transformer';
import { IsInt, IsMongoId, IsOptional, Max, Min } from 'class-validator';

export class ListSessionsDto implements ListSessionsQuery {
  @IsOptional()
  @IsMongoId()
  bookId?: string;

  @IsOptional()
  @IsMongoId()
  cursor?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SESSION_LIMITS.sessionsPageMaxSize)
  limit?: number;
}

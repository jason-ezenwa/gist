import {
  Controller,
  Get,
  HttpStatus,
  Param,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { SessionDetail } from '@gist/contracts';
import type { Response } from 'express';
import type { SessionUser } from '../common/common.types';
import { CurrentUser } from '../common/current-user.decorator';
import { RequireProfileGuard } from '../profile/require-profile.guard';
import { SessionsService } from './sessions.service';

// A chapter's chat, found by its book and chapter. Unknown or another
// reader's ids are a 404.
@Controller('books/:bookId/chapters/:chapterId/session')
@UseGuards(RequireProfileGuard)
export class ChapterSessionController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get()
  get(
    @CurrentUser() user: SessionUser,
    @Param('bookId') bookId: string,
    @Param('chapterId') chapterId: string,
  ): Promise<SessionDetail> {
    return this.sessionsService.getForChapter(user.id, bookId, chapterId);
  }

  // "Join the chat": 201 for a new chat, 200 for the one already there.
  @Post()
  async create(
    @CurrentUser() user: SessionUser,
    @Param('bookId') bookId: string,
    @Param('chapterId') chapterId: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SessionDetail> {
    const { created, session } = await this.sessionsService.createForChapter(
      user.id,
      bookId,
      chapterId,
    );

    response.status(created ? HttpStatus.CREATED : HttpStatus.OK);

    return session;
  }
}

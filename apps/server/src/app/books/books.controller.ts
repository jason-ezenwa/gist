import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  addToShelfSchema,
  finishChapterSchema,
  UPLOAD_PURPOSES,
  type AddBookResponse,
  type BookDetail,
  type FinishChapterResponse,
  type RecapResponse,
  type ShelfBook,
} from '@gist/contracts';
import type { Response } from 'express';
import type { SessionUser } from '../common/common.types';
import { CurrentUser } from '../common/current-user.decorator';
import { ParseWithSchemaPipe } from '../common/parse-with-schema.pipe';
import { RequireProfileGuard } from '../profile/require-profile.guard';
import { ThrottlePerUser } from '../throttle/throttle-per-user.decorator';
import { BOOK_UPLOAD_THROTTLE } from './books.constants';
import { BooksService } from './books.service';
import { RecapsService } from './recaps/recaps.service';

// Every query is scoped to the session user, so another reader's book is a 404.
@Controller('books')
@UseGuards(RequireProfileGuard)
export class BooksController {
  constructor(
    private readonly booksService: BooksService,
    private readonly recapsService: RecapsService,
  ) {}

  // Uploads and reads a book into a draft for the preview.
  @Post()
  @ThrottlePerUser({ default: BOOK_UPLOAD_THROTTLE })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: UPLOAD_PURPOSES.book.maxBytes, files: 1 },
    }),
  )
  async add(
    @CurrentUser() user: SessionUser,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AddBookResponse> {
    if (!file) throw new BadRequestException('file is required');

    const result = await this.booksService.addBookDraft(user.id, file);
    response.status(result.result === 'draft' ? HttpStatus.CREATED : HttpStatus.OK);

    return result;
  }

  @Get()
  list(@CurrentUser() user: SessionUser): Promise<ShelfBook[]> {
    return this.booksService.listShelf(user.id);
  }

  @Get(':bookId')
  get(
    @CurrentUser() user: SessionUser,
    @Param('bookId') bookId: string,
  ): Promise<BookDetail> {
    return this.booksService.getBook(user.id, bookId);
  }

  // "Add to my shelf". The body can only say that.
  @Patch(':bookId')
  addToShelf(
    @CurrentUser() user: SessionUser,
    @Param('bookId') bookId: string,
    @Body(new ParseWithSchemaPipe(addToShelfSchema)) _body: unknown,
  ): Promise<ShelfBook> {
    return this.booksService.addToShelf(user.id, bookId);
  }

  // "I've finished …". The body can only say that.
  @Patch(':bookId/chapters/:chapterId')
  finishChapter(
    @CurrentUser() user: SessionUser,
    @Param('bookId') bookId: string,
    @Param('chapterId') chapterId: string,
    @Body(new ParseWithSchemaPipe(finishChapterSchema)) _body: unknown,
  ): Promise<FinishChapterResponse> {
    return this.booksService.finishChapter(user.id, bookId, chapterId);
  }

  // Polled while the recap is being written.
  @Get(':bookId/chapters/:chapterId/recap')
  getRecap(
    @CurrentUser() user: SessionUser,
    @Param('bookId') bookId: string,
    @Param('chapterId') chapterId: string,
  ): Promise<RecapResponse> {
    return this.recapsService.get(user.id, bookId, chapterId);
  }

  // "Try again" on a failed recap.
  @Post(':bookId/chapters/:chapterId/recap')
  @HttpCode(HttpStatus.OK)
  retryRecap(
    @CurrentUser() user: SessionUser,
    @Param('bookId') bookId: string,
    @Param('chapterId') chapterId: string,
  ): Promise<RecapResponse> {
    return this.recapsService.retry(user.id, bookId, chapterId);
  }

  // "Remove from shelf".
  @Delete(':bookId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser() user: SessionUser,
    @Param('bookId') bookId: string,
  ): Promise<void> {
    return this.booksService.removeBook(user.id, bookId);
  }
}

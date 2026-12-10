import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import {
  type ProfileResponse,
  type UploadedFileRef,
} from '@agent-app/contracts';
import type { SessionUser } from '../common/common.types';
import { CurrentUser } from '../common/current-user.decorator';
import { UploadFileDto } from '../storage/dto/upload-file.dto';
import { ThrottlePerUser } from '../throttle/throttle-per-user.decorator';
import { UPLOAD_THROTTLE } from '../throttle/throttle.constants';
import { StorageService } from '../storage/storage.service';
import { UploadFileInterceptor } from '../storage/upload-file.interceptor';
import { CreateProfileDto } from './dto/create-profile.dto';
import { ProfileService } from './profile.service';
import { toProfileResponse } from './profile.utils';

@Controller('profiles')
export class ProfileController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly storageService: StorageService,
  ) {}

  // A profile's files are uploaded before the profile exists.
  @Post('uploads')
  @ThrottlePerUser(UPLOAD_THROTTLE)
  @UseInterceptors(UploadFileInterceptor('profile-file'))
  async upload(
    @CurrentUser() user: SessionUser,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: UploadFileDto,
  ): Promise<UploadedFileRef> {
    if (!file) {
      throw new BadRequestException('file is required');
    }

    return this.storageService.uploadPending(user.id, dto.purpose, file);
  }

  @Post()
  async create(
    @CurrentUser() user: SessionUser,
    @Body() dto: CreateProfileDto,
  ): Promise<ProfileResponse> {
    return toProfileResponse(await this.profileService.create(user.id, dto));
  }

  @Get('me')
  async getMe(@CurrentUser() user: SessionUser): Promise<ProfileResponse> {
    const profile = await this.profileService.findByUserId(user.id);

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    return toProfileResponse(profile);
  }
}

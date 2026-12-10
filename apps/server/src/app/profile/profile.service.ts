import { ConflictException, Injectable, Logger } from '@nestjs/common';
import {
  PROFILE_FILE_PURPOSE,
  type ProfileAnswerInputs,
} from '@agent-app/contracts';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { isDuplicateKeyError } from '../../lib/mongo-errors/mongo-errors';
import { StorageService } from '../storage/storage.service';
import type { StoredFile } from '../storage/storage.types';
import type { CreateProfileDto } from './dto/create-profile.dto';
import { ProfileGateService } from './profile-gate.service';
import { Profile, ProfileDocument } from './profile.schema';
import { PROFILE_FILE_FIELDS } from './profile.constants';
import { uploadsIn, withCommittedFiles } from './profile.utils';

@Injectable()
export class ProfileService {
  private readonly logger = new Logger(ProfileService.name);

  constructor(
    @InjectModel(Profile.name)
    private readonly profileModel: Model<ProfileDocument>,
    private readonly storageService: StorageService,
    private readonly profileGateService: ProfileGateService,
  ) {}

  async findByUserId(userId: string): Promise<ProfileDocument | null> {
    return this.profileModel.findOne({ user: new Types.ObjectId(userId) });
  }

  // Finishes onboarding.
  async create(
    userId: string,
    dto: CreateProfileDto,
  ): Promise<ProfileDocument> {
    // Checked before any storage work, so a sequential duplicate costs nothing.
    if (await this.profileGateService.existsForUser(userId)) {
      throw new ConflictException('Profile already exists');
    }

    const files = await this.commitFiles(userId, dto.answers);

    const profile = new Profile();
    profile.user = new Types.ObjectId(userId);
    profile.answers = withCommittedFiles(dto.answers, files);

    try {
      const saved = await new this.profileModel(profile).save();
      this.logger.log('Profile created', { userId, profileId: saved.id });

      return saved;
    } catch (error) {
      await this.discardUnusedFiles(files.map(([, file]) => file));

      // A concurrent submit won the insert.
      if (isDuplicateKeyError(error)) {
        throw new ConflictException('Profile already exists');
      }

      throw error;
    }
  }

  // Copied before any write, so a missing key saves nothing. Pending objects
  // stay for the lifecycle rule, so a retry can copy them again.
  private async commitFiles(
    userId: string,
    answers: ProfileAnswerInputs,
  ): Promise<[string, StoredFile][]> {
    const results = await Promise.allSettled(
      uploadsIn(answers).map(
        async ([key, upload]): Promise<[string, StoredFile]> => [
          key,
          await this.storageService.commit(
            userId,
            PROFILE_FILE_PURPOSE,
            upload,
          ),
        ],
      ),
    );

    const committed = results.flatMap((result) =>
      result.status === 'fulfilled' ? [result.value] : [],
    );

    const failure = results.find((result) => result.status === 'rejected');

    if (failure) {
      await this.discardUnusedFiles(committed.map(([, file]) => file));
      throw failure.reason;
    }

    return committed;
  }

  // A concurrent submit of the same key may own the path, so only an
  // unreferenced copy is removed. Cleanup failure must not mask the error.
  private async discardUnusedFiles(files: StoredFile[]): Promise<void> {
    await Promise.all(
      files.map(async ({ path }) => {
        try {
          if (!(await this.isFileInUse(path))) {
            await this.storageService.delete(path);
          }
        } catch (error) {
          this.logger.warn('Committed file cleanup failed', { path, error });
        }
      }),
    );
  }

  private async isFileInUse(path: string): Promise<boolean> {
    const found = await this.profileModel.exists({
      $or: PROFILE_FILE_FIELDS.map((field) => ({
        [`answers.${field.key}.path`]: path,
      })),
    });

    return found !== null;
  }
}

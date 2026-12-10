import {
  UPLOAD_KEY_PATTERN,
  UPLOAD_MIME_TYPES,
  type UploadedFileRef,
  type UploadMimeType,
} from '@agent-app/contracts';
import { IsIn, Matches } from 'class-validator';

export class UploadedFileRefDto implements UploadedFileRef {
  @Matches(UPLOAD_KEY_PATTERN, { message: 'key is not a valid upload key' })
  key: string;

  @IsIn(UPLOAD_MIME_TYPES)
  mimeType: UploadMimeType;
}

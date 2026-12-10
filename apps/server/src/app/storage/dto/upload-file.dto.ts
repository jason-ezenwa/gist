import { UPLOAD_PURPOSE_VALUES, type UploadPurpose } from '@agent-app/contracts';
import { IsIn } from 'class-validator';

export class UploadFileDto {
  @IsIn(UPLOAD_PURPOSE_VALUES)
  purpose: UploadPurpose;
}

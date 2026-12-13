import {
  BadRequestException,
  PayloadTooLargeException,
} from '@nestjs/common';
import {
  BYTES_PER_MB,
  FILE_EXTENSIONS,
  UPLOAD_PURPOSES,
  type UploadMimeType,
  type UploadPurposeConfig,
  type UploadedFileRef,
  type UploadPurpose,
} from '@gist/contracts';
import type { StorageStage } from './storage.types';

export function buildStorageFolder(
  stage: StorageStage,
  userId: string,
  purpose: UploadPurpose,
): string {
  return `${stage}/${userId}/${purpose}`;
}

// The key's extension was set from the uploaded file's type.
export function assertMimeTypeMatchesKey({ key, mimeType }: UploadedFileRef) {
  if (!key.endsWith(`.${FILE_EXTENSIONS[mimeType]}`)) {
    throw new BadRequestException(`mimeType does not match upload ${key}`);
  }
}

export function encodeOriginalName(name: string): string {
  return encodeURIComponent(name);
}

export function decodeOriginalName(encoded: string | undefined): string | null {
  if (!encoded) return null;

  try {
    return decodeURIComponent(encoded);
  } catch {
    return null;
  }
}

// A file's type is in the purpose's allowlist and its size within the limit.
export function assertAllowedUpload(
  purpose: UploadPurpose,
  mimeType: string,
  size: number,
): UploadMimeType {
  const config: UploadPurposeConfig = UPLOAD_PURPOSES[purpose];

  if (!(config.mimeTypes as readonly string[]).includes(mimeType)) {
    throw new BadRequestException(`${mimeType} is not allowed for ${purpose}`);
  }

  if (size > config.maxBytes) {
    throw new PayloadTooLargeException(
      `${purpose} must be at most ${config.maxBytes / BYTES_PER_MB} MB`,
    );
  }

  return mimeType as UploadMimeType;
}

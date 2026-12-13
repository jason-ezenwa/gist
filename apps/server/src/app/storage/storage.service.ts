import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import {
  FILE_EXTENSIONS,
  type UploadedFileRef,
  type UploadPurpose,
} from '@gist/contracts';
import { nanoid } from 'nanoid';
import { StorageObjectNotFoundError } from './storage-bucket';
import { R2Bucket } from './r2-bucket';
import { ORIGINAL_NAME_METADATA_KEY } from './storage.constants';
import type { StoredFile, UploadFile } from './storage.types';
import {
  assertAllowedUpload,
  assertMimeTypeMatchesKey,
  buildStorageFolder,
  decodeOriginalName,
  encodeOriginalName,
} from './storage.utils';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);

  constructor(private readonly bucket: R2Bucket) {}

  async uploadPending(
    userId: string,
    purpose: UploadPurpose,
    file: UploadFile,
  ): Promise<UploadedFileRef> {
    return this.putPending(userId, purpose, file.buffer, file.mimetype, file.size, {
      [ORIGINAL_NAME_METADATA_KEY]: encodeOriginalName(file.originalname),
    });
  }

  // A file the server made itself, such as a book's cover, waiting under
  // `pending/` to be committed with the record it belongs to.
  async savePending(
    userId: string,
    purpose: UploadPurpose,
    buffer: Buffer,
    mimeType: string,
  ): Promise<UploadedFileRef> {
    return this.putPending(userId, purpose, buffer, mimeType, buffer.length, {});
  }

  // Pending objects are left in place for the bucket's lifecycle rule, so a
  // retried commit finds them again.
  async commit(
    userId: string,
    purpose: UploadPurpose,
    upload: UploadedFileRef,
  ): Promise<StoredFile> {
    assertMimeTypeMatchesKey(upload);

    const source = `${buildStorageFolder('pending', userId, purpose)}/${upload.key}`;
    const destination = `${buildStorageFolder('users', userId, purpose)}/${upload.key}`;

    try {
      const copied = await this.bucket.copy(source, destination);

      return {
        path: destination,
        mimeType: upload.mimeType,
        originalName:
          decodeOriginalName(copied.metadata[ORIGINAL_NAME_METADATA_KEY]) ??
          upload.key,
        size: copied.size,
      };
    } catch (error) {
      // Keys resolve under the caller's own folder, so another user's key 404s.
      if (error instanceof StorageObjectNotFoundError) {
        throw new NotFoundException(`Upload ${upload.key} was not found`);
      }

      this.logger.error('Storage copy failed', { source, destination, error });
      throw error;
    }
  }

  async read(path: string): Promise<Buffer> {
    return this.logFailure('read', path, () => this.bucket.get(path));
  }

  async delete(path: string): Promise<void> {
    await this.logFailure('delete', path, () => this.bucket.delete(path));
  }

  // A signed URL is a bearer credential; callers decide who may have one.
  async getSignedUrl(path: string, expiresInMs: number): Promise<string> {
    return this.bucket.getSignedUrl(path, Math.ceil(expiresInMs / 1000));
  }

  private async putPending(
    userId: string,
    purpose: UploadPurpose,
    buffer: Buffer,
    declaredType: string,
    size: number,
    metadata: Record<string, string>,
  ): Promise<UploadedFileRef> {
    const mimeType = assertAllowedUpload(purpose, declaredType, size);
    const key = `${nanoid()}.${FILE_EXTENSIONS[mimeType]}`;
    const path = `${buildStorageFolder('pending', userId, purpose)}/${key}`;

    await this.logFailure('put', path, () =>
      this.bucket.put(path, buffer, { contentType: mimeType, metadata }),
    );

    return { key, mimeType };
  }

  private async logFailure<T>(
    operation: string,
    path: string,
    run: () => Promise<T>,
  ): Promise<T> {
    try {
      return await run();
    } catch (error) {
      this.logger.error('Storage operation failed', { operation, path, error });
      throw error;
    }
  }
}

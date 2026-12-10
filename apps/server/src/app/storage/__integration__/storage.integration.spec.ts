import {
  BadRequestException,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  fakeR2 as bucket,
  R2_BUCKET_URL,
} from '../../../../test/integration/fake-r2';
import { StorageModule } from '../storage.module';
import { StorageService } from '../storage.service';
import type { UploadFile } from '../storage.types';

const MB = 1024 * 1024;
const PDF = 'application/pdf';

const PNG = 'image/png';

const file = (overrides: Partial<UploadFile> = {}): UploadFile => ({
  buffer: Buffer.from('%PDF-1.7'),
  mimetype: PDF,
  size: 8,
  originalname: 'Ada Obi notes.pdf',
  ...overrides,
});

describe('StorageService (integration)', () => {
  let service: StorageService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        StorageModule,
      ],
    }).compile();

    service = moduleRef.get(StorageService);
  });

  describe('uploadPending', () => {
    it('stores the file under the pending folder and returns its key', async () => {
      const upload = file();

      const result = await service.uploadPending(
        'user-1',
        'profile-file',
        upload,
      );

      expect(result).toEqual({
        key: expect.stringMatching(/^[A-Za-z0-9_-]{21}\.pdf$/),
        mimeType: PDF,
      });

      expect(
        bucket.objects.get(`pending/user-1/profile-file/${result.key}`),
      ).toEqual({
        data: upload.buffer,
        contentType: PDF,
        metadata: { 'original-name': 'Ada%20Obi%20notes.pdf' },
      });
    });

    it('accepts a PNG up to 5 MB and gives its key a .png extension', async () => {
      const result = await service.uploadPending(
        'user-1',
        'profile-file',
        file({ mimetype: PNG, size: 5 * MB }),
      );

      expect(result.key.endsWith('.png')).toBe(true);
    });

    it('rejects a type outside the allowlist', async () => {
      await expect(
        service.uploadPending(
          'user-1',
          'profile-file',
          file({ mimetype: 'image/gif' }),
        ),
      ).rejects.toThrow(BadRequestException);

      expect(bucket.objects.size).toBe(0);
    });

    it('rejects a file one byte over 5 MB', async () => {
      await expect(
        service.uploadPending(
          'user-1',
          'profile-file',
          file({ size: 5 * MB + 1 }),
        ),
      ).rejects.toThrow(PayloadTooLargeException);

      expect(bucket.objects.size).toBe(0);
    });
  });

  describe('commit', () => {
    it('copies the pending upload into the user folder and describes it', async () => {
      const upload = file();

      const ref = await service.uploadPending(
        'user-1',
        'profile-file',
        upload,
      );

      const stored = await service.commit('user-1', 'profile-file', ref);

      expect(stored).toEqual({
        path: `users/user-1/profile-file/${ref.key}`,
        mimeType: PDF,
        originalName: 'Ada Obi notes.pdf',
        size: upload.buffer.length,
      });

      expect(bucket.objects.get(stored.path)?.data).toEqual(upload.buffer);
    });

    it('throws NotFoundException for a key another user uploaded', async () => {
      const ref = await service.uploadPending(
        'user-2',
        'profile-file',
        file(),
      );

      await expect(
        service.commit('user-1', 'profile-file', ref),
      ).rejects.toThrow(NotFoundException);

      expect(bucket.objects.has(`users/user-1/profile-file/${ref.key}`)).toBe(
        false,
      );
    });

    it('throws BadRequestException when the type does not match the key', async () => {
      const ref = await service.uploadPending(
        'user-1',
        'profile-file',
        file(),
      );

      await expect(
        service.commit('user-1', 'profile-file', { ...ref, mimeType: PNG }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('delete', () => {
    it('removes the object at the path and leaves the others', async () => {
      const kept = await service.uploadPending(
        'user-1',
        'profile-file',
        file(),
      );

      const removed = await service.uploadPending(
        'user-1',
        'profile-file',
        file(),
      );

      await service.delete(`pending/user-1/profile-file/${removed.key}`);

      expect([...bucket.objects.keys()]).toEqual([
        `pending/user-1/profile-file/${kept.key}`,
      ]);
    });
  });

  describe('getSignedUrl', () => {
    it('returns a URL for the path that expires after the given time', async () => {
      const url = new URL(
        await service.getSignedUrl(
          'users/user-1/profile-file/a.pdf',
          5 * 60 * 1000,
        ),
      );

      expect(`${url.origin}${url.pathname}`).toBe(
        `${R2_BUCKET_URL}/users/user-1/profile-file/a.pdf`,
      );

      expect(url.searchParams.get('X-Amz-Expires')).toBe('300');
    });
  });
});

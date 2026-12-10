import { Controller, Get, INestApplication, UseGuards } from '@nestjs/common';
import { Types } from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp } from '../../../../test/integration/create-test-app';
import { getTestDatabase } from '../../../../test/integration/database';
import { fakeR2 } from '../../../../test/integration/fake-r2';
import {
  signUp,
  TEST_ORIGIN,
} from '../../../lib/__integration__/sign-up.fixture';
import { ProfileGateModule } from '../profile-gate.module';
import { RequireProfileGuard } from '../require-profile.guard';

const PDF = 'application/pdf';

const PNG = 'image/png';

const MB = 1024 * 1024;

@Controller('test-profile-gate')
@UseGuards(RequireProfileGuard)
class ProfileGatedController {
  @Get()
  get() {
    return { ok: true };
  }
}

const answers = {
  role: 'Product designer',
  'experience-level': 'experienced',
  goals: 'Plan my week.',
};

describe('Profile (integration)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp({
      controllers: [ProfileGatedController],
      imports: [ProfileGateModule],
    });
  });

  afterAll(async () => {
    await app.close();
  });

  const upload = (
    cookie: string[] | undefined,
    file: { data: Buffer; filename: string; contentType: string } | null,
    purpose = 'profile-file',
  ) => {
    const req = request(app.getHttpServer())
      .post('/api/profiles/uploads')
      .set('Origin', TEST_ORIGIN);

    if (cookie) req.set('Cookie', cookie);
    req.field('purpose', purpose);

    if (file) {
      req.attach('file', file.data, {
        filename: file.filename,
        contentType: file.contentType,
      });
    }

    return req;
  };

  const pdf = (size = 64) => ({
    data: Buffer.alloc(size, 'a'),
    filename: 'Brief.pdf',
    contentType: PDF,
  });

  const createProfile = (cookie: string[] | undefined, body: object) => {
    const req = request(app.getHttpServer())
      .post('/api/profiles')
      .set('Origin', TEST_ORIGIN);

    if (cookie) req.set('Cookie', cookie);

    return req.send(body);
  };

  const getMe = (cookie?: string[]) => {
    const req = request(app.getHttpServer())
      .get('/api/profiles/me')
      .set('Origin', TEST_ORIGIN);

    if (cookie) req.set('Cookie', cookie);

    return req;
  };

  const getGated = (cookie: string[]) =>
    request(app.getHttpServer())
      .get('/api/test-profile-gate')
      .set('Origin', TEST_ORIGIN)
      .set('Cookie', cookie);

  const findProfile = (userId: string) =>
    getTestDatabase()
      .collection('profiles')
      .findOne({ user: new Types.ObjectId(userId) });

  describe('onboarding', () => {
    it('creates the profile from the answers alone, leaving out an optional file', async () => {
      const { cookie } = await signUp(app);

      expect((await getMe(cookie)).status).toBe(404);

      const created = await createProfile(cookie, { answers });

      expect(created.status).toBe(201);

      expect(created.body).toEqual({
        id: expect.any(String),
        answers,
        createdAt: expect.any(String),
      });

      const me = await getMe(cookie);
      expect(me.status).toBe(200);
      expect(me.body).toEqual(created.body);
    });

    it('commits an uploaded file and returns it without its storage path', async () => {
      const { cookie, userId } = await signUp(app);
      const uploaded = await upload(cookie, pdf());

      expect(uploaded.status).toBe(201);

      expect(uploaded.body).toEqual({
        key: expect.stringMatching(/^[A-Za-z0-9_-]{21}\.pdf$/),
        mimeType: PDF,
      });

      const created = await createProfile(cookie, {
        answers: { ...answers, 'reference-file': uploaded.body },
      });

      expect(created.status).toBe(201);

      const file = { originalName: 'Brief.pdf', mimeType: PDF, size: 64 };
      expect(created.body.answers).toEqual({
        ...answers,
        'reference-file': file,
      });

      const path = `users/${userId}/profile-file/${uploaded.body.key}`;
      expect(fakeR2.objects.get(path)?.data).toEqual(pdf().data);

      expect((await findProfile(userId))?.answers['reference-file']).toEqual({
        ...file,
        path,
      });

      expect((await getMe(cookie)).body).toEqual(created.body);
    });

    it('accepts an image', async () => {
      const { cookie } = await signUp(app);

      const uploaded = await upload(cookie, {
        data: Buffer.from('png'),
        filename: 'screenshot.png',
        contentType: PNG,
      });

      const created = await createProfile(cookie, {
        answers: { ...answers, 'reference-file': uploaded.body },
      });

      expect(uploaded.body.mimeType).toBe(PNG);
      expect(created.status).toBe(201);
    });

    it('refuses a second profile with 409', async () => {
      const { cookie } = await signUp(app);

      await createProfile(cookie, { answers }).expect(201);

      const response = await createProfile(cookie, { answers });

      expect(response.status).toBe(409);

      expect(
        await getTestDatabase().collection('profiles').countDocuments(),
      ).toBe(1);
    });

    it('keeps a non-ASCII file name intact', async () => {
      const { cookie, userId } = await signUp(app);

      const uploaded = await upload(cookie, {
        ...pdf(),
        filename: 'Ọkọlọ brief.pdf',
      });

      await createProfile(cookie, {
        answers: { ...answers, 'reference-file': uploaded.body },
      }).expect(201);

      expect(
        (await findProfile(userId))?.answers['reference-file'].originalName,
      ).toBe('Ọkọlọ brief.pdf');
    });

    it('creates one profile from concurrent submits and keeps no stray file', async () => {
      const { cookie, userId } = await signUp(app);

      const [first, second] = await Promise.all([
        upload(cookie, pdf()),
        upload(cookie, pdf()),
      ]);

      const responses = await Promise.all([
        createProfile(cookie, {
          answers: { ...answers, 'reference-file': first.body },
        }),
        createProfile(cookie, {
          answers: { ...answers, 'reference-file': second.body },
        }),
      ]);

      expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
      expect(
        await getTestDatabase().collection('profiles').countDocuments(),
      ).toBe(1);

      const profile = await findProfile(userId);

      const committed = [...fakeR2.objects.keys()].filter((path) =>
        path.startsWith(`users/${userId}/`),
      );

      expect(committed).toEqual([profile?.answers['reference-file'].path]);
    });

    it("refuses another user's upload key with 404 and creates nothing", async () => {
      const owner = await signUp(app, { email: 'owner@example.com' });
      const other = await signUp(app, { email: 'other@example.com' });
      const uploaded = await upload(owner.cookie, pdf());

      const response = await createProfile(other.cookie, {
        answers: { ...answers, 'reference-file': uploaded.body },
      });

      expect(response.status).toBe(404);

      expect(
        await getTestDatabase().collection('profiles').countDocuments(),
      ).toBe(0);
    });

    it('refuses a file type that does not match its key with 400', async () => {
      const { cookie } = await signUp(app);
      const uploaded = await upload(cookie, pdf());

      const response = await createProfile(cookie, {
        answers: {
          ...answers,
          'reference-file': { ...uploaded.body, mimeType: PNG },
        },
      });

      expect(response.status).toBe(400);
    });

    it('refuses invalid answers with 400 and creates nothing', async () => {
      const { cookie } = await signUp(app);

      const response = await createProfile(cookie, {
        answers: { ...answers, role: '' },
      });

      expect(response.status).toBe(400);

      expect(
        await getTestDatabase().collection('profiles').countDocuments(),
      ).toBe(0);
    });
  });

  describe('POST /api/profiles/uploads', () => {
    it('refuses a type outside the allowlist with 400', async () => {
      const { cookie } = await signUp(app);

      const response = await upload(cookie, {
        data: Buffer.from('gif'),
        filename: 'animation.gif',
        contentType: 'image/gif',
      });

      expect(response.status).toBe(400);
    });

    it('refuses a request without a file with 400', async () => {
      const { cookie } = await signUp(app);

      expect((await upload(cookie, null)).status).toBe(400);
    });

    it('refuses two files with 400', async () => {
      const { cookie } = await signUp(app);

      const response = await upload(cookie, pdf()).attach(
        'file',
        Buffer.from('b'),
        { filename: 'b.pdf', contentType: PDF },
      );

      expect(response.status).toBe(400);
    });

    it('refuses an unknown purpose with 400', async () => {
      const { cookie } = await signUp(app);

      expect((await upload(cookie, pdf(), 'avatar')).status).toBe(400);
    });

    it('refuses a file over 5 MB with 413', async () => {
      const { cookie } = await signUp(app);

      const response = await upload(cookie, pdf(5 * MB + 1));

      expect(response.status).toBe(413);
    });
  });

  describe('without a session', () => {
    it('refuses every endpoint with 401', async () => {
      expect((await getMe()).status).toBe(401);
      expect((await upload(undefined, pdf())).status).toBe(401);
      expect((await createProfile(undefined, { answers })).status).toBe(401);
    });
  });

  describe('RequireProfileGuard', () => {
    it('refuses a user without a profile with 403', async () => {
      const { cookie } = await signUp(app);

      expect((await getGated(cookie)).status).toBe(403);
    });

    it('lets a user with a profile through', async () => {
      const { cookie } = await signUp(app);

      await createProfile(cookie, { answers }).expect(201);

      const response = await getGated(cookie);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ ok: true });
    });
  });
});

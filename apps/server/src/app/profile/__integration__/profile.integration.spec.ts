import { Controller, Get, INestApplication, UseGuards } from '@nestjs/common';
import { Types } from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp } from '../../../../test/integration/create-test-app';
import { getTestDatabase } from '../../../../test/integration/database';
import {
  signUp,
  TEST_ORIGIN,
} from '../../../lib/__integration__/sign-up.fixture';
import { ProfileGateModule } from '../profile-gate.module';
import { RequireProfileGuard } from '../require-profile.guard';

@Controller('test-profile-gate')
@UseGuards(RequireProfileGuard)
class ProfileGatedController {
  @Get()
  get() {
    return { ok: true };
  }
}

const preferences = { genres: ['romance', 'mysteries'], recapStyle: 'messy' };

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

  const withSession = (req: request.Test, cookie?: string[]) => {
    req.set('Origin', TEST_ORIGIN);
    if (cookie) req.set('Cookie', cookie);

    return req;
  };

  const createProfile = (cookie: string[] | undefined, body: object) =>
    withSession(request(app.getHttpServer()).post('/api/profiles'), cookie).send(
      body,
    );

  const getMe = (cookie?: string[]) =>
    withSession(request(app.getHttpServer()).get('/api/profiles/me'), cookie);

  const updateMe = (cookie: string[] | undefined, body: object) =>
    withSession(
      request(app.getHttpServer()).patch('/api/profiles/me'),
      cookie,
    ).send(body);

  const getGated = (cookie: string[]) =>
    withSession(request(app.getHttpServer()).get('/api/test-profile-gate'), cookie);

  const countProfiles = () =>
    getTestDatabase().collection('profiles').countDocuments();

  describe('POST /api/profiles', () => {
    it('creates the profile from the reading preferences', async () => {
      const { cookie } = await signUp(app);

      expect((await getMe(cookie)).status).toBe(404);

      const created = await createProfile(cookie, preferences);

      expect(created.status).toBe(201);

      expect(created.body).toEqual({
        id: expect.any(String),
        ...preferences,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
    });

    it('refuses a second profile with 409', async () => {
      const { cookie } = await signUp(app);

      await createProfile(cookie, preferences).expect(201);

      const response = await createProfile(cookie, {
        genres: ['fantasy'],
        recapStyle: 'brief',
      });

      expect(response.status).toBe(409);
      expect(await countProfiles()).toBe(1);
      expect((await getMe(cookie)).body).toMatchObject(preferences);
    });

    it('creates one profile from concurrent submits', async () => {
      const { cookie } = await signUp(app);

      const responses = await Promise.all([
        createProfile(cookie, preferences),
        createProfile(cookie, preferences),
      ]);

      expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
      expect(await countProfiles()).toBe(1);
    });

    it.each([
      ['no genres', { ...preferences, genres: [] }],
      ['an unknown genre', { ...preferences, genres: ['westerns'] }],
      ['a genre twice', { ...preferences, genres: ['romance', 'romance'] }],
      ['an unknown recap style', { ...preferences, recapStyle: 'chaotic' }],
      ['no recap style', { genres: preferences.genres }],
      ['an unknown field', { ...preferences, answers: {} }],
    ])('refuses %s with 400 and creates nothing', async (_, body) => {
      const { cookie } = await signUp(app);

      const response = await createProfile(cookie, body);

      expect(response.status).toBe(400);
      expect(await countProfiles()).toBe(0);
    });
  });

  describe('GET /api/profiles/me', () => {
    it("returns the user's profile", async () => {
      const { cookie } = await signUp(app);
      const created = await createProfile(cookie, preferences);

      const response = await getMe(cookie);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(created.body);
    });

    it('returns 404 without a profile', async () => {
      const { cookie } = await signUp(app);

      expect((await getMe(cookie)).status).toBe(404);
    });
  });

  describe('PATCH /api/profiles/me', () => {
    it('changes only the genres', async () => {
      const { cookie } = await signUp(app);
      const created = await createProfile(cookie, preferences);

      const response = await updateMe(cookie, { genres: ['big-ideas'] });

      expect(response.status).toBe(200);

      expect(response.body).toEqual({
        ...created.body,
        genres: ['big-ideas'],
        updatedAt: expect.any(String),
      });

      expect((await getMe(cookie)).body).toEqual(response.body);
    });

    it('changes only the recap style', async () => {
      const { cookie } = await signUp(app);
      await createProfile(cookie, preferences);

      const response = await updateMe(cookie, { recapStyle: 'thoughtful' });

      expect(response.status).toBe(200);

      expect(response.body).toMatchObject({
        genres: preferences.genres,
        recapStyle: 'thoughtful',
      });
    });

    it('changes both preferences and moves updatedAt on', async () => {
      const { cookie } = await signUp(app);
      const created = await createProfile(cookie, preferences);
      const longAgo = new Date('2026-01-01T00:00:00.000Z');

      await getTestDatabase()
        .collection('profiles')
        .updateOne(
          { _id: new Types.ObjectId(created.body.id) },
          { $set: { updatedAt: longAgo } },
        );

      const response = await updateMe(cookie, {
        genres: ['memoir', 'literary'],
        recapStyle: 'brief',
      });

      expect(response.status).toBe(200);

      expect(response.body).toMatchObject({
        id: created.body.id,
        genres: ['memoir', 'literary'],
        recapStyle: 'brief',
        createdAt: created.body.createdAt,
      });

      expect(Date.parse(response.body.updatedAt)).toBeGreaterThan(
        longAgo.getTime(),
      );

      expect((await getMe(cookie)).body).toEqual(response.body);
    });

    it('returns 404 without a profile and creates none', async () => {
      const { cookie } = await signUp(app);

      const response = await updateMe(cookie, { recapStyle: 'brief' });

      expect(response.status).toBe(404);
      expect(await countProfiles()).toBe(0);
    });

    it.each([
      ['an empty body', {}],
      ['no genres', { genres: [] }],
      ['an unknown genre', { genres: ['westerns'] }],
      ['a genre twice', { genres: ['memoir', 'memoir'] }],
      ['an unknown recap style', { recapStyle: 'chaotic' }],
      ['a null recap style', { recapStyle: null }],
      ['an unknown field', { recapStyle: 'brief', name: 'Someone Else' }],
    ])('refuses %s with 400 and changes nothing', async (_, body) => {
      const { cookie } = await signUp(app);
      const created = await createProfile(cookie, preferences);

      const response = await updateMe(cookie, body);

      expect(response.status).toBe(400);
      expect((await getMe(cookie)).body).toEqual(created.body);
    });
  });

  describe('without a session', () => {
    it('refuses every endpoint with 401', async () => {
      expect((await getMe()).status).toBe(401);
      expect((await createProfile(undefined, preferences)).status).toBe(401);
      expect((await updateMe(undefined, { recapStyle: 'brief' })).status).toBe(
        401,
      );
    });
  });

  describe('RequireProfileGuard', () => {
    it('refuses a user without a profile with 403', async () => {
      const { cookie } = await signUp(app);

      expect((await getGated(cookie)).status).toBe(403);
    });

    it('lets a user with a profile through', async () => {
      const { cookie } = await signUp(app);

      await createProfile(cookie, preferences).expect(201);

      const response = await getGated(cookie);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ ok: true });
    });
  });
});

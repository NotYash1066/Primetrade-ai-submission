import { JwtService } from '@nestjs/jwt';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './helpers/test-app';
import { loginAndGetToken } from './helpers/http';
import {
  prisma,
  resetDatabase,
  seedUsers,
  seededPasswords,
} from './helpers/test-db';

describe('Auth integration', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase();
    await seedUsers();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('registers a standard user with validated input', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email: 'fresh@example.com', password: 'FreshPass123!' })
      .expect(201);

    expect(response.body).toEqual(
      expect.objectContaining({
        accessToken: expect.any(String),
        user: expect.objectContaining({
          email: 'fresh@example.com',
          role: 'USER',
        }),
      }),
    );

    const savedUser = await prisma.user.findUnique({
      where: { email: 'fresh@example.com' },
    });
    expect(savedUser?.passwordHash).toBeDefined();
    expect(savedUser?.passwordHash).not.toBe('FreshPass123!');
  });

  it('returns the locked 409 contract for duplicate registration', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email: 'user@primetrade.local', password: 'User123!' })
      .expect(409);

    expect(response.body).toEqual({
      error: 'CONFLICT',
      message: 'Email is already registered',
    });
  });

  it('logs in successfully and returns the authenticated profile', async () => {
    const token = await loginAndGetToken(
      app,
      'user@primetrade.local',
      seededPasswords.user,
    );

    const me = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(me.body).toEqual(
      expect.objectContaining({
        email: 'user@primetrade.local',
        role: 'USER',
      }),
    );
  });

  it('returns 401 for missing, malformed, and expired tokens on /auth/me', async () => {
    const missingToken = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .expect(401);
    expect(missingToken.body).toEqual({
      error: 'UNAUTHORIZED',
      message: 'Authentication required or token is invalid',
    });

    const malformedToken = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer not-a-real-token')
      .expect(401);
    expect(malformedToken.body).toEqual({
      error: 'UNAUTHORIZED',
      message: 'Authentication required or token is invalid',
    });

    const jwtService = new JwtService({ secret: process.env.JWT_SECRET });
    const expiredToken = await jwtService.signAsync(
      { sub: 'missing-user', email: 'ghost@example.com', role: 'USER' },
      { expiresIn: '-10s' },
    );

    const expiredResponse = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`)
      .expect(401);
    expect(expiredResponse.body).toEqual({
      error: 'UNAUTHORIZED',
      message: 'Authentication required or token is invalid',
    });
  });

  it('returns 401 for invalid task endpoint tokens too', async () => {
    const missingToken = await request(app.getHttpServer())
      .get('/api/v1/tasks')
      .expect(401);
    expect(missingToken.body).toEqual({
      error: 'UNAUTHORIZED',
      message: 'Authentication required or token is invalid',
    });

    const malformedToken = await request(app.getHttpServer())
      .get('/api/v1/tasks')
      .set('Authorization', 'Bearer malformed-token')
      .expect(401);
    expect(malformedToken.body).toEqual({
      error: 'UNAUTHORIZED',
      message: 'Authentication required or token is invalid',
    });

    const jwtService = new JwtService({ secret: process.env.JWT_SECRET });
    const expiredToken = await jwtService.signAsync(
      { sub: 'missing-user', email: 'ghost@example.com', role: 'USER' },
      { expiresIn: '-10s' },
    );

    const expiredResponse = await request(app.getHttpServer())
      .get('/api/v1/tasks')
      .set('Authorization', `Bearer ${expiredToken}`)
      .expect(401);
    expect(expiredResponse.body).toEqual({
      error: 'UNAUTHORIZED',
      message: 'Authentication required or token is invalid',
    });
  });
});

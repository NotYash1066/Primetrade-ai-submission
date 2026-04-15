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

describe('RBAC integration', () => {
  let app: INestApplication;
  let seededData: Awaited<ReturnType<typeof seedUsers>>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase();
    seededData = await seedUsers();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('returns 403 for non-admin users on the admin route', async () => {
    const token = await loginAndGetToken(
      app,
      'user@primetrade.local',
      seededPasswords.user,
    );

    const response = await request(app.getHttpServer())
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);

    expect(response.body).toEqual({
      error: 'FORBIDDEN',
      message: 'You do not have permission to perform this action',
    });
  });

  it('allows admins to access the admin user listing', async () => {
    const token = await loginAndGetToken(
      app,
      'admin@primetrade.local',
      seededPasswords.admin,
    );

    const response = await request(app.getHttpServer())
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(response.body).toHaveLength(3);
    expect(response.body[0]).toEqual(
      expect.objectContaining({
        email: 'admin@primetrade.local',
        role: 'ADMIN',
      }),
    );
  });

  it('allows admins to override task ownership for updates and deletes', async () => {
    const adminToken = await loginAndGetToken(
      app,
      'admin@primetrade.local',
      seededPasswords.admin,
    );
    const otherUserToken = await loginAndGetToken(
      app,
      'other@primetrade.local',
      seededPasswords.userTwo,
    );

    await request(app.getHttpServer())
      .patch(`/api/v1/tasks/${seededData.existingTask.id}`)
      .set('Authorization', `Bearer ${otherUserToken}`)
      .send({ title: 'Should fail' })
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/api/v1/tasks/${seededData.existingTask.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Admin override update' })
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/api/v1/tasks/${seededData.existingTask.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(204);
  });
});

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

describe('Tasks integration', () => {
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

  it('supports create, list, fetch, update, and delete for task owners', async () => {
    const token = await loginAndGetToken(
      app,
      'user@primetrade.local',
      seededPasswords.user,
    );

    const created = await request(app.getHttpServer())
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Ship CRUD demo', description: 'Create task via API' })
      .expect(201);

    expect(created.body).toEqual(
      expect.objectContaining({
        title: 'Ship CRUD demo',
        ownerId: expect.any(String),
        status: 'TODO',
      }),
    );

    const list = await request(app.getHttpServer())
      .get('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(list.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: created.body.id }),
      ]),
    );

    await request(app.getHttpServer())
      .get(`/api/v1/tasks/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const updated = await request(app.getHttpServer())
      .patch(`/api/v1/tasks/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'DONE' })
      .expect(200);
    expect(updated.body.status).toBe('DONE');

    await request(app.getHttpServer())
      .delete(`/api/v1/tasks/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204);
  });

  it('returns locked 403 envelopes for cross-user access attempts', async () => {
    const otherUserToken = await loginAndGetToken(
      app,
      'other@primetrade.local',
      seededPasswords.userTwo,
    );

    for (const method of ['get', 'patch', 'delete'] as const) {
      const response = await request(app.getHttpServer())
        [method](`/api/v1/tasks/${seededData.existingTask.id}`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send(method === 'patch' ? { title: 'nope' } : undefined)
        .expect(403);

      expect(response.body).toEqual({
        error: 'FORBIDDEN',
        message: 'You do not have permission to perform this action',
      });
    }
  });

  it('shows broader task visibility to admins', async () => {
    const adminToken = await loginAndGetToken(
      app,
      'admin@primetrade.local',
      seededPasswords.admin,
    );
    const userToken = await loginAndGetToken(
      app,
      'user@primetrade.local',
      seededPasswords.user,
    );

    await request(app.getHttpServer())
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'User owned task' })
      .expect(201);

    await prisma.task.create({
      data: {
        title: 'Other user task',
        ownerId: seededData.secondUser.id,
        status: 'TODO',
      },
    });

    const userList = await request(app.getHttpServer())
      .get('/api/v1/tasks')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    const adminList = await request(app.getHttpServer())
      .get('/api/v1/tasks')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(adminList.body.length).toBeGreaterThan(userList.body.length);
  });
});

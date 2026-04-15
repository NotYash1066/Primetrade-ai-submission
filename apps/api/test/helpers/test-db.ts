import bcrypt from 'bcrypt';
import { PrismaClient, Role, TaskStatus } from '@prisma/client';

export const prisma = new PrismaClient({
  datasources: process.env.DATABASE_URL
    ? {
        db: {
          url: process.env.DATABASE_URL,
        },
      }
    : undefined,
});

export const seededPasswords = {
  admin: 'Admin123!',
  user: 'User123!',
  userTwo: 'UserTwo123!',
};

export async function resetDatabase(): Promise<void> {
  await prisma.task.deleteMany();
  await prisma.user.deleteMany();
}

export async function seedUsers() {
  const [adminHash, userHash, userTwoHash] = await Promise.all([
    bcrypt.hash(seededPasswords.admin, 10),
    bcrypt.hash(seededPasswords.user, 10),
    bcrypt.hash(seededPasswords.userTwo, 10),
  ]);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@primetrade.local',
      passwordHash: adminHash,
      role: Role.ADMIN,
    },
  });

  const user = await prisma.user.create({
    data: {
      email: 'user@primetrade.local',
      passwordHash: userHash,
      role: Role.USER,
    },
  });

  const secondUser = await prisma.user.create({
    data: {
      email: 'other@primetrade.local',
      passwordHash: userTwoHash,
      role: Role.USER,
    },
  });

  const existingTask = await prisma.task.create({
    data: {
      title: 'Seeded task',
      description: 'Owned by the main seeded user',
      status: TaskStatus.TODO,
      ownerId: user.id,
    },
  });

  return { admin, user, secondUser, existingTask };
}

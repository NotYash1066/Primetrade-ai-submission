import bcrypt from 'bcrypt';
import { PrismaClient, Role, TaskStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const adminEmail = (
    process.env.ADMIN_SEED_EMAIL ?? 'admin@primetrade.local'
  ).toLowerCase();
  const adminPassword = process.env.ADMIN_SEED_PASSWORD ?? 'Admin123!';
  const userEmail = (
    process.env.USER_SEED_EMAIL ?? 'user@primetrade.local'
  ).toLowerCase();
  const userPassword = process.env.USER_SEED_PASSWORD ?? 'User123!';

  const [adminHash, userHash] = await Promise.all([
    bcrypt.hash(adminPassword, 10),
    bcrypt.hash(userPassword, 10),
  ]);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { passwordHash: adminHash, role: Role.ADMIN },
    create: { email: adminEmail, passwordHash: adminHash, role: Role.ADMIN },
  });

  const user = await prisma.user.upsert({
    where: { email: userEmail },
    update: { passwordHash: userHash, role: Role.USER },
    create: { email: userEmail, passwordHash: userHash, role: Role.USER },
  });

  await prisma.task.createMany({
    data: [
      {
        title: 'Review Primetrade submission API',
        description:
          'Ensure Swagger, auth flow, and RBAC behavior are visible.',
        status: TaskStatus.IN_PROGRESS,
        ownerId: admin.id,
      },
      {
        title: 'Prepare task CRUD demo',
        description:
          'Use the seeded user to show create/update/delete interactions.',
        status: TaskStatus.TODO,
        ownerId: user.id,
      },
    ],
    skipDuplicates: true,
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

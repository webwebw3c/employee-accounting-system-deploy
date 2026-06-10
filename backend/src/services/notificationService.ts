import { prisma } from '../config/prisma';

export async function createNotification(input: {
  userId: number;
  title: string;
  message: string;
  link?: string;
}) {
  return prisma.notification.create({
    data: {
      userId: input.userId,
      title: input.title,
      message: input.message,
      link: input.link
    }
  });
}

export async function notifyByRoles(roles: string[], payload: { title: string; message: string; link?: string }) {
  const users = await prisma.user.findMany({
    where: {
      role: { name: { in: roles } },
      isActive: true
    },
    select: { id: true }
  });

  if (users.length === 0) {
    return;
  }

  await prisma.notification.createMany({
    data: users.map((user) => ({
      userId: user.id,
      title: payload.title,
      message: payload.message,
      link: payload.link
    }))
  });
}

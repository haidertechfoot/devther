import { auth } from "@/shared/auth/auth";
import { prisma } from "@/infrastructure/database/prisma";
import { headers } from "next/headers";

export async function getSession() {
  try {
    return await auth.api.getSession({
      headers: await headers(),
    });
  } catch {
    return null;
  }
}

export async function getCurrentUserContext() {
  const session = await getSession();
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      status: true,
      profile: {
        select: {
          username: true,
          headline: true,
          status: true,
          completion: true,
        },
      },
      roles: {
        select: {
          role: { select: { name: true } },
        },
      },
      _count: {
        select: {
          notifications: { where: { isRead: false } },
        },
      },
    },
  });

  if (!user || user.status === "SUSPENDED") return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image,
    username: user.profile?.username || null,
    headline: user.profile?.headline || null,
    careerStatus: user.profile?.status || null,
    roles: user.roles.map((r) => r.role.name),
    unreadNotifications: user._count.notifications,
  };
}

export async function requireAuth() {
  const session = await getSession();
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }
  return session;
}

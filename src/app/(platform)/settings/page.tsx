import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/shared/auth/session";
import { prisma } from "@/infrastructure/database/prisma";
import { SettingsClient } from "./settings-client";

export const metadata = {
  title: "Settings & Privacy",
};

async function SettingsLoader() {
  const session = await getSession();
  if (!session?.user?.id) {
    redirect("/auth?redirect=%2Fsettings");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      profile: {
        select: {
          username: true,
          headline: true,
          bio: true,
          country: true,
          timezone: true,
          status: true,
          skills: true,
          github: true,
          linkedin: true,
          portfolio: true,
          visibility: true,
        },
      },
    },
  });

  if (!user) redirect("/auth");

  const roles = await prisma.role.findMany({
    orderBy: { name: "asc" },
    select: { name: true },
  });
  const currentRoles = await prisma.userRole.findMany({
    where: { userId: session.user.id },
    select: { role: { select: { name: true } } },
  });

  return (
    <SettingsClient
      user={user}
      availableRoles={roles.map((role) => role.name)}
      currentRoles={currentRoles.map((entry) => entry.role.name)}
      testingMode={process.env.DEVTHER_TEST_ADMIN_ROLES === "1"}
    />
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="h-72 rounded-2xl bg-muted/40 animate-pulse" />}>
      <SettingsLoader />
    </Suspense>
  );
}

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

  return <SettingsClient user={user} />;
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="h-72 rounded-2xl bg-muted/40 animate-pulse" />}>
      <SettingsLoader />
    </Suspense>
  );
}

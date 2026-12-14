import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/shared/auth/session";
import { prisma } from "@/infrastructure/database/prisma";
import { OnboardingClient } from "./onboarding-client";

export const metadata = {
  title: "Onboarding",
};

async function OnboardingLoader() {
  const session = await getSession();
  if (!session?.user?.id) {
    redirect("/auth?redirect=%2Fonboarding");
  }

  const profile = await prisma.profile.findUnique({
    where: { userId: session.user.id },
    select: { username: true },
  });

  return (
    <OnboardingClient
      defaultName={session.user.name || "builder"}
      existingUsername={profile?.username || null}
      testingMode={process.env.DEVTHER_TEST_ADMIN_ROLES === "1"}
    />
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div className="h-72 rounded-2xl bg-muted/40 animate-pulse" />}>
      <OnboardingLoader />
    </Suspense>
  );
}

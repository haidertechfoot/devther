import { Suspense } from "react";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";
import { MentorsClient } from "./mentors-client";

export const metadata = {
  title: "Mentors",
  description: "Connect with experienced engineers, educators, and founders.",
};

async function MentorsLoader() {
  const session = await getSession();
  const userId = session?.user?.id || null;

  const [mentors, sent, received] = await Promise.all([
    prisma.mentorProfile.findMany({
      where: { isApproved: true },
      orderBy: { rating: "desc" },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
            profile: { select: { username: true, country: true } },
          },
        },
      },
    }),
    userId
      ? prisma.mentorRequest.findMany({
          where: { requesterId: userId },
          orderBy: { createdAt: "desc" },
          include: { mentor: { select: { name: true } } },
        })
      : Promise.resolve([]),
    userId
      ? prisma.mentorRequest.findMany({
          where: { mentorId: userId },
          orderBy: { createdAt: "desc" },
          include: { requester: { select: { name: true } } },
        })
      : Promise.resolve([]),
  ]);

  return (
    <MentorsClient
      initialMentors={mentors}
      initialSent={sent}
      initialReceived={received}
      currentUserId={userId}
    />
  );
}

export default function MentorsPage() {
  return (
    <Suspense fallback={<div className="h-64 rounded-2xl bg-muted/40 animate-pulse" />}>
      <MentorsLoader />
    </Suspense>
  );
}

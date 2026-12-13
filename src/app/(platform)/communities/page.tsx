import { Suspense } from "react";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";
import { CommunitiesClient, CommunityCardItem } from "./communities-client";

export const metadata = {
  title: "Communities",
  description:
    "Small rooms for specific stacks, universities, and ideas. Open to everyone or join-by-request.",
};

async function CommunitiesLoader() {
  const session = await getSession();
  const userId = session?.user?.id;

  const communities = await prisma.community.findMany({
    orderBy: [{ lastActivityAt: "desc" }, { createdAt: "desc" }],
    include: {
      _count: { select: { members: true, posts: true } },
      members: userId ? { where: { userId }, select: { role: true } } : false,
    },
  });

  const items: CommunityCardItem[] = communities.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    category: c.category,
    visibility: c.visibility,
    lastActivityAt: c.lastActivityAt.toISOString(),
    memberCount: c._count.members,
    postCount: c._count.posts,
    membershipRole:
      Array.isArray(c.members) && c.members[0] ? c.members[0].role : null,
  }));

  return (
    <CommunitiesClient
      initialCommunities={items}
      isAuthenticated={Boolean(userId)}
    />
  );
}

export default function CommunitiesPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-10 w-56 rounded-xl bg-muted animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="h-44 rounded-2xl border border-border bg-muted/40 animate-pulse"
              />
            ))}
          </div>
        </div>
      }
    >
      <CommunitiesLoader />
    </Suspense>
  );
}

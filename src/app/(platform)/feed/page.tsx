import { Suspense } from "react";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";
import { FeedClient, FeedPostItem } from "./feed-client";

export const metadata = {
  title: "Feed",
  description: "Latest engineering discussions, project showcases, and community updates.",
};

async function FeedLoader() {
  const session = await getSession();
  const userId = session?.user?.id;

  const [posts, communities] = await Promise.all([
    prisma.post.findMany({
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
      take: 30,
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
            profile: { select: { username: true, headline: true, status: true } },
          },
        },
        community: { select: { id: true, name: true, slug: true } },
        votes: { select: { userId: true, value: true } },
        bookmarks: userId ? { where: { userId }, select: { userId: true } } : false,
        _count: { select: { comments: true } },
        question: { select: { id: true, acceptedAnswerId: true } },
      },
    }),
    prisma.community.findMany({
      select: { id: true, name: true, slug: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const items: FeedPostItem[] = posts.map((p) => ({
    id: p.id,
    type: p.type,
    title: p.title,
    content: p.content,
    codeSnippet: p.codeSnippet,
    tags: p.tags,
    isPinned: p.isPinned,
    createdAt: p.createdAt.toISOString(),
    author: p.author,
    community: p.community,
    score: p.votes.reduce((s, v) => s + v.value, 0),
    userVote: userId ? p.votes.find((v) => v.userId === userId)?.value || 0 : 0,
    isBookmarked: Array.isArray(p.bookmarks) && p.bookmarks.length > 0,
    commentCount: p._count.comments,
    question: p.question,
  }));

  return (
    <FeedClient
      initialPosts={items}
      communities={communities}
      isAuthenticated={Boolean(userId)}
    />
  );
}

export default function FeedPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-10 w-48 rounded-xl bg-muted animate-pulse" />
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-40 rounded-2xl border border-border bg-muted/40 animate-pulse"
            />
          ))}
        </div>
      }
    >
      <FeedLoader />
    </Suspense>
  );
}

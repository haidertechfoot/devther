import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Users, Globe, Lock, ShieldCheck, ArrowLeft } from "lucide-react";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";
import { Badge } from "@/shared/ui/badge";
import { FeedClient, FeedPostItem } from "../../feed/feed-client";

async function CommunityDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await getSession();
  const userId = session?.user?.id;

  const community = await prisma.community.findUnique({
    where: { slug },
    include: {
      _count: { select: { members: true, posts: true } },
      members: userId ? { where: { userId }, select: { role: true } } : false,
    },
  });

  if (!community) notFound();

  const membershipRole =
    Array.isArray(community.members) && community.members[0]
      ? community.members[0].role
      : null;

  const canViewPosts =
    community.visibility === "PUBLIC" ||
    (membershipRole && membershipRole !== "PENDING");

  const posts = canViewPosts
    ? await prisma.post.findMany({
        where: { communityId: community.id },
        orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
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
      })
    : [];

  const feedItems: FeedPostItem[] = posts.map((p) => ({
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
    <div className="space-y-6">
      <Link
        href="/communities"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        All communities
      </Link>

      <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="size-14 rounded-2xl bg-primary/15 text-primary grid place-items-center text-2xl font-bold shrink-0">
              {community.name[0]}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-semibold">
                  {community.name}
                </h1>
                <Badge variant="secondary">{community.category}</Badge>
              </div>
              <div className="text-xs mono text-muted-foreground mt-1 flex items-center gap-3">
                <span>c/{community.slug}</span>
                <span className="inline-flex items-center gap-1">
                  <Users className="size-3.5" />
                  {community._count.members} members
                </span>
                <span className="inline-flex items-center gap-1">
                  {community.visibility === "PUBLIC" ? (
                    <Globe className="size-3" />
                  ) : community.visibility === "RESTRICTED" ? (
                    <ShieldCheck className="size-3" />
                  ) : (
                    <Lock className="size-3" />
                  )}
                  {community.visibility.toLowerCase()}
                </span>
              </div>
            </div>
          </div>
        </div>

        {community.description && (
          <p className="text-sm text-muted-foreground leading-relaxed">
            {community.description}
          </p>
        )}

        {community.rules.length > 0 && (
          <div className="pt-3 border-t border-border">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 mono">
              Room Rules
            </div>
            <ul className="grid sm:grid-cols-3 gap-2 text-xs text-muted-foreground">
              {community.rules.map((rule, i) => (
                <li key={i} className="rounded-lg bg-muted/50 px-3 py-2">
                  {i + 1}. {rule}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {canViewPosts ? (
        <FeedClient
          initialPosts={feedItems}
          communities={[{ id: community.id, name: community.name, slug: community.slug }]}
          defaultCommunityId={community.id}
          isAuthenticated={Boolean(userId)}
        />
      ) : (
        <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-2">
          <Lock className="size-6 mx-auto text-muted-foreground" />
          <h2 className="text-lg font-semibold">Members-only room</h2>
          <p className="text-sm text-muted-foreground">
            Request membership from the Communities directory to view and post in{" "}
            {community.name}.
          </p>
        </div>
      )}
    </div>
  );
}

export default function CommunityDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-64 rounded-2xl bg-muted/40 animate-pulse" />}>
      <CommunityDetailLoader params={params} />
    </Suspense>
  );
}

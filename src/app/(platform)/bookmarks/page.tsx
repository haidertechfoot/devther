import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";
import { Badge } from "@/shared/ui/badge";

export const metadata = { title: "Bookmarks" };

async function BookmarksLoader() {
  const session = await getSession();
  if (!session?.user?.id) redirect("/auth?redirect=%2Fbookmarks");

  const [savedPosts, savedJobs] = await Promise.all([
    prisma.bookmark.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      include: {
        post: {
          include: {
            author: { select: { name: true } },
            question: { select: { id: true } },
          },
        },
      },
    }),
    prisma.savedJob.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      include: {
        job: { include: { organization: { select: { name: true } } } },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Bookmarks</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Saved discussions, questions, and job listings.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <h2 className="text-base font-semibold">Saved Posts &amp; Q&amp;A</h2>
          {savedPosts.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-6 text-xs text-muted-foreground">
              No saved posts yet. Bookmark posts from the Feed.
            </div>
          ) : (
            savedPosts.map((b) => (
              <Link
                key={b.postId}
                href={b.post.question ? `/questions/${b.post.question.id}` : "/feed"}
                className="block rounded-2xl border border-border bg-card p-4 hover-lift space-y-1"
              >
                <Badge variant="secondary" className="text-[10px]">
                  {b.post.type}
                </Badge>
                <div className="font-semibold text-sm">{b.post.title}</div>
                <div className="text-xs text-muted-foreground">
                  by {b.post.author.name}
                </div>
              </Link>
            ))
          )}
        </div>

        <div className="space-y-3">
          <h2 className="text-base font-semibold">Saved Opportunities</h2>
          {savedJobs.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-6 text-xs text-muted-foreground">
              No saved jobs yet. Save roles from Opportunities.
            </div>
          ) : (
            savedJobs.map((s) => (
              <Link
                key={s.jobId}
                href={`/opportunities/${s.job.slug}`}
                className="block rounded-2xl border border-border bg-card p-4 hover-lift space-y-1"
              >
                <div className="font-semibold text-sm">{s.job.title}</div>
                <div className="text-xs text-muted-foreground">
                  {s.job.organization.name} · {s.job.location}
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default function BookmarksPage() {
  return (
    <Suspense fallback={<div className="h-64 rounded-2xl bg-muted/40 animate-pulse" />}>
      <BookmarksLoader />
    </Suspense>
  );
}

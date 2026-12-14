import { Suspense } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { prisma } from "@/infrastructure/database/prisma";
import { getCurrentUserContext } from "@/shared/auth/session";
import { PlatformShellNav } from "@/shared/ui/navigation";
import { AdminClient } from "./admin-client";

export const metadata = {
  title: "Admin Console",
};

async function AdminLoader() {
  const user = await getCurrentUserContext();
  const isAllowed =
    user?.roles?.some((r) =>
      ["PLATFORM_ADMIN", "SUPER_ADMIN", "COMMUNITY_MOD"].includes(r)
    ) ?? false;

  if (!user || !isAllowed) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <PlatformShellNav user={user} />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="rounded-2xl border border-border bg-card p-8 max-w-md text-center space-y-3">
            <ShieldAlert className="size-8 mx-auto text-destructive" />
            <h1 className="text-xl font-semibold">Restricted Console</h1>
            <p className="text-sm text-muted-foreground">
              Administrator or moderator permissions are required to access this workspace.
            </p>
            <Link
              href={user ? "/feed" : "/auth?redirect=%2Fadmin"}
              className="inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground px-5 h-9 text-xs font-semibold"
            >
              {user ? "Return to feed" : "Sign in"}
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const [userCount, postCount, jobs, pendingReports, reports, pendingOrgs, pendingUnis, auditLogs, users, roles, communities, posts, comments] =
    await Promise.all([
      prisma.user.count(),
      prisma.post.count(),
      prisma.job.count({ where: { status: "PUBLISHED" } }),
      prisma.report.count({ where: { status: "PENDING" } }),
      prisma.report.findMany({
        orderBy: { createdAt: "desc" },
        take: 25,
        include: { reporter: { select: { name: true } } },
      }),
      prisma.organization.findMany({ where: { verified: false }, take: 20 }),
      prisma.university.findMany({ where: { verified: false }, take: 20 }),
      prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 25 }),
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          id: true,
          name: true,
          email: true,
          status: true,
          profile: { select: { username: true } },
          roles: { select: { role: { select: { id: true, name: true } } } },
        },
      }),
      prisma.role.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
      prisma.community.findMany({
        orderBy: { name: "asc" },
        take: 100,
        select: {
          id: true,
          name: true,
          slug: true,
          moderators: { select: { userId: true, user: { select: { name: true, email: true } } } },
        },
      }),
      prisma.post.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        select: { id: true, title: true, author: { select: { name: true, email: true } } },
      }),
      prisma.comment.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        select: { id: true, content: true, author: { select: { name: true, email: true } } },
      }),
    ]);

  return (
    <div className="min-h-screen flex flex-col bg-background pb-16 md:pb-0">
      <PlatformShellNav user={user} />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6">
        <AdminClient
          metrics={{ users: userCount, posts: postCount, jobs, pendingReports }}
          initialReports={reports.map((r) => ({
            ...r,
            createdAt: r.createdAt.toISOString(),
            resolvedAt: r.resolvedAt?.toISOString() || null,
          }))}
          initialOrgs={pendingOrgs}
          initialUnis={pendingUnis}
          auditLogs={auditLogs.map((a) => ({
            ...a,
            createdAt: a.createdAt.toISOString(),
          }))}
          users={users}
          roles={roles}
          communities={communities}
          posts={posts}
          comments={comments}
        />
      </main>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <AdminLoader />
    </Suspense>
  );
}

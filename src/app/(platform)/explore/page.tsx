import { Suspense } from "react";
import Link from "next/link";
import { ShieldCheck, GraduationCap, Building2, Users } from "lucide-react";
import { prisma } from "@/infrastructure/database/prisma";
import { Badge } from "@/shared/ui/badge";

export const metadata = {
  title: "Explore",
  description: "Discover communities, verified organizations, universities, and builders across DEVTHER.",
};

async function ExploreLoader() {
  const [communities, universities, organizations, builders] = await Promise.all([
    prisma.community.findMany({
      take: 6,
      orderBy: { lastActivityAt: "desc" },
      include: { _count: { select: { members: true } } },
    }),
    prisma.university.findMany({ take: 6, orderBy: { name: "asc" } }),
    prisma.organization.findMany({
      take: 6,
      orderBy: { verified: "desc" },
      include: { _count: { select: { jobs: true } } },
    }),
    prisma.profile.findMany({
      where: { isPublic: true },
      take: 6,
      include: { user: { select: { name: true } } },
    }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
          Explore DEVTHER
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Universities, verified engineering organizations, communities, and builders.
        </p>
      </div>

      {/* Communities */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Users className="size-4 text-primary" /> Communities
          </h2>
          <Link href="/communities" className="text-xs font-semibold underline">
            View all
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {communities.map((c) => (
            <Link
              key={c.id}
              href={`/communities/${c.slug}`}
              className="rounded-2xl border border-border bg-card p-4 hover-lift"
            >
              <div className="font-semibold text-sm">{c.name}</div>
              <div className="text-xs mono text-muted-foreground mt-0.5">
                c/{c.slug} · {c._count.members} members
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Organizations & Universities */}
      <div className="grid md:grid-cols-2 gap-6">
        <section className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Building2 className="size-4 text-primary" /> Organizations
          </h2>
          <div className="space-y-2.5">
            {organizations.map((org) => (
              <div
                key={org.id}
                className="rounded-2xl border border-border bg-card p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-sm flex items-center gap-1.5">
                    <span className="truncate">{org.name}</span>
                    {org.verified && (
                      <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                    {org.bio}
                  </p>
                </div>
                <Badge variant="secondary" className="mono text-[10px] shrink-0">
                  {org._count.jobs} roles
                </Badge>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <GraduationCap className="size-4 text-primary" /> Universities
          </h2>
          <div className="space-y-2.5">
            {universities.map((uni) => (
              <div
                key={uni.id}
                className="rounded-2xl border border-border bg-card p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-sm flex items-center gap-1.5">
                    <span className="truncate">{uni.name}</span>
                    {uni.verified && (
                      <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground mono mt-0.5">
                    {uni.country} {uni.domain ? `· ${uni.domain}` : ""}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* People */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Featured Builders</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {builders.map((b) => (
            <Link
              key={b.id}
              href={`/u/${b.username}`}
              className="rounded-2xl border border-border bg-card p-4 hover-lift space-y-1"
            >
              <div className="font-semibold text-sm">{b.user.name}</div>
              <div className="text-xs mono text-muted-foreground">@{b.username}</div>
              {b.headline && (
                <p className="text-xs text-muted-foreground line-clamp-1 pt-1">
                  {b.headline}
                </p>
              )}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="h-64 rounded-2xl bg-muted/40 animate-pulse" />}>
      <ExploreLoader />
    </Suspense>
  );
}

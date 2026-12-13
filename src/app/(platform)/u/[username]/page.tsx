import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, Github, Globe, MessageSquare, Lock } from "lucide-react";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";

async function ProfileLoader({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const [session, profile] = await Promise.all([
    getSession(),
    prisma.profile.findUnique({
      where: { username },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
            posts: {
              orderBy: { createdAt: "desc" },
              take: 6,
              select: { id: true, title: true, type: true, createdAt: true },
            },
            projectMembers: {
              include: {
                project: { select: { title: true, slug: true, status: true } },
              },
            },
          },
        },
      },
    }),
  ]);

  if (!profile) notFound();

  const isSelf = session?.user?.id === profile.userId;
  if (profile.visibility === "PRIVATE" && !isSelf) {
    return (
      <div className="rounded-2xl border border-border bg-card p-10 text-center space-y-2 max-w-lg mx-auto">
        <Lock className="size-6 mx-auto text-muted-foreground" />
        <h1 className="text-xl font-semibold">Private Profile</h1>
        <p className="text-sm text-muted-foreground">
          @{profile.username} has restricted public profile visibility.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <Avatar className="size-16">
              <AvatarImage src={profile.user.image || undefined} />
              <AvatarFallback className="text-xl font-bold bg-primary/15 text-primary">
                {profile.user.name[0]}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold">{profile.user.name}</h1>
                {profile.status && <Badge variant="secondary">{profile.status}</Badge>}
              </div>
              <div className="text-xs mono text-muted-foreground">
                @{profile.username}
              </div>
              {profile.headline && (
                <p className="text-sm font-medium pt-1">{profile.headline}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isSelf ? (
              <Link
                href="/settings"
                className="inline-flex items-center justify-center rounded-full border border-foreground/25 px-4 h-9 text-xs font-semibold hover:bg-accent"
              >
                Edit profile
              </Link>
            ) : (
              <Link
                href={
                  session?.user?.id
                    ? `/messages?to=${profile.userId}`
                    : `/auth?redirect=${encodeURIComponent("/chat")}`
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-primary text-primary-foreground px-4 h-9 text-xs font-semibold hover:bg-primary/90"
              >
                <MessageSquare className="size-3.5" />
                Message
              </Link>
            )}
          </div>
        </div>

        {profile.bio && (
          <p className="text-sm text-muted-foreground leading-relaxed">
            {profile.bio}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground mono">
          {profile.country && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" />
              {profile.country}
            </span>
          )}
          {profile.github && (
            <a
              href={profile.github}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-foreground"
            >
              <Github className="size-3.5" />
              GitHub
            </a>
          )}
          {profile.portfolio && (
            <a
              href={profile.portfolio}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-foreground"
            >
              <Globe className="size-3.5" />
              Portfolio
            </a>
          )}
        </div>

        {profile.skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border">
            {profile.skills.map((s) => (
              <Badge key={s} variant="secondary" className="mono">
                {s}
              </Badge>
            ))}
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <h2 className="text-base font-semibold">Recent Contributions</h2>
          {profile.user.posts.length === 0 ? (
            <p className="text-xs text-muted-foreground">No public posts yet.</p>
          ) : (
            <div className="space-y-2.5">
              {profile.user.posts.map((post) => (
                <Link
                  key={post.id}
                  href="/feed"
                  className="block rounded-xl border border-border/70 p-3 hover:bg-accent/50 transition-colors"
                >
                  <div className="text-sm font-medium line-clamp-1">
                    {post.title}
                  </div>
                  <div className="text-[11px] mono text-muted-foreground mt-1">
                    {post.type} ·{" "}
                    {new Date(post.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <h2 className="text-base font-semibold">Projects</h2>
          {profile.user.projectMembers.length === 0 ? (
            <p className="text-xs text-muted-foreground">No linked projects yet.</p>
          ) : (
            <div className="space-y-2.5">
              {profile.user.projectMembers.map((pm) => (
                <Link
                  key={pm.project.slug}
                  href="/projects"
                  className="block rounded-xl border border-border/70 p-3 hover:bg-accent/50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{pm.project.title}</span>
                    <Badge variant="secondary" className="text-[10px]">
                      {pm.role}
                    </Badge>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function UserProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-64 rounded-2xl bg-muted/40 animate-pulse" />}>
      <ProfileLoader params={params} />
    </Suspense>
  );
}

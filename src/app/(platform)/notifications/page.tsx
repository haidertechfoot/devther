import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";
import { NotificationsMarkAllButton } from "./notifications-actions";

export const metadata = { title: "Notifications" };

async function NotificationsLoader() {
  const session = await getSession();
  if (!session?.user?.id) redirect("/auth?redirect=%2Fnotifications");

  const notifications = await prisma.notification.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: 40,
  });

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Notifications</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Replies, answers, mentorship requests, and updates.
          </p>
        </div>
        {notifications.some((n) => !n.isRead) && <NotificationsMarkAllButton />}
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          You&apos;re all caught up.
        </div>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <Link
              key={n.id}
              href={n.link || "/feed"}
              className={`block rounded-2xl border p-4 hover-lift ${
                n.isRead ? "border-border bg-card" : "border-primary/40 bg-primary/[0.04]"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs mono text-muted-foreground">
                <span className="font-semibold text-foreground">{n.title}</span>
                <span>
                  {new Date(n.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </div>
              <p className="text-sm text-muted-foreground mt-1">{n.content}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={<div className="h-64 rounded-2xl bg-muted/40 animate-pulse" />}>
      <NotificationsLoader />
    </Suspense>
  );
}

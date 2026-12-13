import { Suspense } from "react";
import { getSession } from "@/shared/auth/session";
import { MessagesClient } from "./messages-client";

export const metadata = {
  title: "Chat",
  description: "Direct peer messaging across the DEVTHER network.",
};

async function MessagesLoader({
  searchParams,
}: {
  searchParams: Promise<{ to?: string }>;
}) {
  const [session, sp] = await Promise.all([getSession(), searchParams]);
  return (
    <MessagesClient
      currentUserId={session?.user?.id || null}
      initialRecipientId={sp.to}
    />
  );
}

export default function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ to?: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-96 rounded-2xl bg-muted/40 animate-pulse" />}>
      <MessagesLoader searchParams={searchParams} />
    </Suspense>
  );
}

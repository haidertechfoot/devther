import { Suspense } from "react";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";
import { EventsClient, EventCardItem } from "./events-client";

export const metadata = {
  title: "Events",
  description: "Workshops, hackathons, and university-to-industry meetups.",
};

async function EventsLoader() {
  const session = await getSession();
  const userId = session?.user?.id;

  const events = await prisma.event.findMany({
    orderBy: { startTime: "asc" },
    include: {
      _count: {
        select: { registrations: { where: { status: "REGISTERED" } } },
      },
      registrations: userId ? { where: { userId }, select: { status: true } } : false,
    },
  });

  const items: EventCardItem[] = events.map((ev) => ({
    id: ev.id,
    slug: ev.slug,
    title: ev.title,
    description: ev.description,
    category: ev.category,
    organizerName: ev.organizerName,
    startTime: ev.startTime.toISOString(),
    endTime: ev.endTime.toISOString(),
    location: ev.location,
    isOnline: ev.isOnline,
    capacity: ev.capacity,
    registeredCount: ev._count.registrations,
    userStatus:
      Array.isArray(ev.registrations) && ev.registrations[0]
        ? ev.registrations[0].status
        : null,
  }));

  return (
    <EventsClient
      initialEvents={items}
      isAuthenticated={Boolean(userId)}
    />
  );
}

export default function EventsPage() {
  return (
    <Suspense fallback={<div className="h-64 rounded-2xl bg-muted/40 animate-pulse" />}>
      <EventsLoader />
    </Suspense>
  );
}

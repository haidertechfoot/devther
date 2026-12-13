import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";

const createEventSchema = z.object({
  title: z.string().min(4).max(160),
  description: z.string().min(15).max(4000),
  category: z.string().min(2).max(40),
  organizerName: z.string().min(2).max(100).optional(),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  location: z.string().max(200).optional(),
  isOnline: z.boolean().default(true),
  capacity: z.number().int().positive().max(10000).optional().nullable(),
});

const registerSchema = z.object({
  eventId: z.string().uuid(),
});

export async function GET() {
  try {
    const session = await getSession();
    const userId = session?.user?.id;

    const events = await prisma.event.findMany({
      orderBy: { startTime: "asc" },
      include: {
        _count: {
          select: {
            registrations: { where: { status: "REGISTERED" } },
          },
        },
        registrations: userId ? { where: { userId }, select: { status: true } } : false,
      },
    });

    const data = events.map((ev) => ({
      id: ev.id,
      slug: ev.slug,
      title: ev.title,
      description: ev.description,
      category: ev.category,
      organizerName: ev.organizerName,
      startTime: ev.startTime,
      endTime: ev.endTime,
      timezone: ev.timezone,
      location: ev.location,
      isOnline: ev.isOnline,
      capacity: ev.capacity,
      registeredCount: ev._count.registrations,
      userStatus:
        Array.isArray(ev.registrations) && ev.registrations[0]
          ? ev.registrations[0].status
          : null,
    }));

    return NextResponse.json({ data });
  } catch (error) {
    console.error("GET /api/v1/events error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to load events" } },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in to register or create events." } },
        { status: 401 }
      );
    }

    const body = await req.json();

    if (body.action === "register") {
      const parsed = registerSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid eventId" } }, { status: 400 });
      }

      const result = await prisma.$transaction(async (tx) => {
        const rows = await tx.$queryRaw<Array<{ id: string; capacity: number | null; title: string }>>`
          SELECT id, capacity, title FROM "Event" WHERE id = ${parsed.data.eventId} FOR UPDATE
        `;
        const ev = rows[0];
        if (!ev) return { error: "NOT_FOUND" as const };

        const existing = await tx.eventRegistration.findUnique({
          where: { userId_eventId: { userId: session.user.id, eventId: ev.id } },
        });
        if (existing && existing.status === "REGISTERED") {
          return { data: existing };
        }

        const currentCount = await tx.eventRegistration.count({
          where: { eventId: ev.id, status: "REGISTERED" },
        });

        const status =
          ev.capacity !== null && currentCount >= ev.capacity
            ? "WAITLISTED"
            : "REGISTERED";

        const reg = await tx.eventRegistration.upsert({
          where: { userId_eventId: { userId: session.user.id, eventId: ev.id } },
          update: { status },
          create: { userId: session.user.id, eventId: ev.id, status },
        });

        return { data: reg };
      });

      if ("error" in result) {
        return NextResponse.json({ error: { code: "NOT_FOUND", message: "Event not found" } }, { status: 404 });
      }
      return NextResponse.json({ data: result.data }, { status: 201 });
    }

    const parsed = createEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message || "Invalid event" } },
        { status: 400 }
      );
    }

    const slug = `${parsed.data.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")}-${Date.now().toString(36).slice(-4)}`;

    const ev = await prisma.event.create({
      data: {
        title: parsed.data.title.trim(),
        slug,
        description: parsed.data.description.trim(),
        category: parsed.data.category.trim(),
        organizerName: parsed.data.organizerName?.trim() || session.user.name,
        startTime: new Date(parsed.data.startTime),
        endTime: new Date(parsed.data.endTime),
        location: parsed.data.location?.trim() || "Online",
        isOnline: parsed.data.isOnline,
        capacity: parsed.data.capacity || null,
      },
    });

    return NextResponse.json({ data: ev }, { status: 201 });
  } catch (error) {
    console.error("POST /api/v1/events error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to process event request" } },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const session = await getSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Unauthorized" } }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const eventId = searchParams.get("eventId");
  if (!eventId) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "eventId required" } }, { status: 400 });
  }

  await prisma.eventRegistration.deleteMany({
    where: { userId: session.user.id, eventId },
  });

  return NextResponse.json({ data: { status: null } });
}

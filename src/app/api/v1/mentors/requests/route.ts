import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";

const createRequestSchema = z.object({
  mentorId: z.string().uuid(),
  topic: z.string().min(3).max(160),
  message: z.string().min(10).max(2000),
});

const updateRequestSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["ACCEPTED", "DECLINED", "COMPLETED"]),
  meetingUrl: z.string().url().optional().nullable(),
});

export async function GET() {
  const session = await getSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Unauthorized" } }, { status: 401 });
  }

  const [sent, received] = await Promise.all([
    prisma.mentorRequest.findMany({
      where: { requesterId: session.user.id },
      orderBy: { createdAt: "desc" },
      include: {
        mentor: { select: { id: true, name: true, profile: { select: { username: true } } } },
      },
    }),
    prisma.mentorRequest.findMany({
      where: { mentorId: session.user.id },
      orderBy: { createdAt: "desc" },
      include: {
        requester: { select: { id: true, name: true, profile: { select: { username: true } } } },
      },
    }),
  ]);

  return NextResponse.json({ data: { sent, received } });
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in to request mentorship." } },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = createRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message || "Invalid request" } },
        { status: 400 }
      );
    }

    if (parsed.data.mentorId === session.user.id) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "You cannot request mentorship from yourself." } },
        { status: 400 }
      );
    }

    const mentorProfile = await prisma.mentorProfile.findUnique({
      where: { userId: parsed.data.mentorId },
    });
    if (!mentorProfile) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Mentor not found" } },
        { status: 404 }
      );
    }

    const request = await prisma.mentorRequest.create({
      data: {
        mentorId: parsed.data.mentorId,
        requesterId: session.user.id,
        topic: parsed.data.topic.trim(),
        message: parsed.data.message.trim(),
      },
    });

    await prisma.notification.create({
      data: {
        userId: parsed.data.mentorId,
        type: "MENTORSHIP",
        title: "New mentorship request",
        content: `${session.user.name} requested guidance on "${parsed.data.topic.trim()}"`,
        link: "/mentors",
      },
    });

    return NextResponse.json({ data: request }, { status: 201 });
  } catch (error) {
    console.error("POST /api/v1/mentors/requests error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to submit mentorship request" } },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Unauthorized" } }, { status: 401 });
    }

    const body = await req.json();
    const parsed = updateRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Invalid update payload" } },
        { status: 400 }
      );
    }

    const existing = await prisma.mentorRequest.findUnique({ where: { id: parsed.data.id } });
    if (!existing) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Request not found" } }, { status: 404 });
    }
    if (existing.mentorId !== session.user.id) {
      return NextResponse.json({ error: { code: "FORBIDDEN", message: "Only the mentor can update this request." } }, { status: 403 });
    }

    const updated = await prisma.mentorRequest.update({
      where: { id: existing.id },
      data: {
        status: parsed.data.status,
        meetingUrl: parsed.data.meetingUrl || existing.meetingUrl,
      },
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error("PATCH /api/v1/mentors/requests error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to update request" } },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";

const mentorProfileSchema = z.object({
  title: z.string().min(2).max(100),
  company: z.string().max(100).optional().nullable(),
  bio: z.string().min(20).max(2000),
  expertise: z.array(z.string().min(1)).min(1).max(8),
  topics: z.array(z.string().min(1)).min(1).max(8),
  languages: z.array(z.string().min(1)).default(["English"]),
  sessionFormat: z.string().default("1:1 Video · 30 min"),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim();

    const mentors = await prisma.mentorProfile.findMany({
      where: {
        isApproved: true,
        ...(q
          ? {
              OR: [
                { bio: { contains: q, mode: "insensitive" } },
                { title: { contains: q, mode: "insensitive" } },
                { company: { contains: q, mode: "insensitive" } },
                { user: { name: { contains: q, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      orderBy: { rating: "desc" },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
            profile: { select: { username: true, country: true } },
          },
        },
        _count: { select: { requests: true } },
      },
    });

    return NextResponse.json({ data: mentors });
  } catch (error) {
    console.error("GET /api/v1/mentors error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to load mentors" } },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in to register as a mentor." } },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = mentorProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message || "Invalid mentor profile" } },
        { status: 400 }
      );
    }

    const mentor = await prisma.mentorProfile.upsert({
      where: { userId: session.user.id },
      update: {
        title: parsed.data.title.trim(),
        company: parsed.data.company?.trim() || null,
        bio: parsed.data.bio.trim(),
        expertise: parsed.data.expertise,
        topics: parsed.data.topics,
        languages: parsed.data.languages,
        sessionFormat: parsed.data.sessionFormat,
      },
      create: {
        userId: session.user.id,
        title: parsed.data.title.trim(),
        company: parsed.data.company?.trim() || null,
        bio: parsed.data.bio.trim(),
        expertise: parsed.data.expertise,
        topics: parsed.data.topics,
        languages: parsed.data.languages,
        sessionFormat: parsed.data.sessionFormat,
      },
    });

    return NextResponse.json({ data: mentor }, { status: 201 });
  } catch (error) {
    console.error("POST /api/v1/mentors error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to save mentor profile" } },
      { status: 500 }
    );
  }
}

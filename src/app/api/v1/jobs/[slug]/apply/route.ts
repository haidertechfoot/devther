import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";

const applySchema = z.object({
  coverNote: z.string().min(10).max(3000),
  cvUrl: z.string().url().optional().nullable(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in to apply." } },
        { status: 401 }
      );
    }

    const { slug } = await context.params;
    const body = await req.json();
    const parsed = applySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Please include a short cover note (10+ chars)." } },
        { status: 400 }
      );
    }

    const job = await prisma.job.findUnique({ where: { slug } });
    if (!job || job.status !== "PUBLISHED") {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Opportunity is not open." } },
        { status: 404 }
      );
    }

    if (job.deadline && job.deadline < new Date()) {
      return NextResponse.json(
        { error: { code: "CONFLICT", message: "Application deadline has passed." } },
        { status: 409 }
      );
    }

    const existing = await prisma.application.findUnique({
      where: { jobId_userId: { jobId: job.id, userId: session.user.id } },
    });
    if (existing) {
      return NextResponse.json(
        { error: { code: "CONFLICT", message: "You have already applied to this role." } },
        { status: 409 }
      );
    }

    const app = await prisma.application.create({
      data: {
        jobId: job.id,
        userId: session.user.id,
        coverNote: parsed.data.coverNote.trim(),
        cvUrl: parsed.data.cvUrl || null,
      },
    });

    return NextResponse.json({ data: app }, { status: 201 });
  } catch (error) {
    console.error("POST apply error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to submit application" } },
      { status: 500 }
    );
  }
}

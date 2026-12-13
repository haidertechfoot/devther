import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";

const enrollSchema = z.object({
  pathId: z.string().uuid(),
});

const progressSchema = z.object({
  pathId: z.string().uuid(),
  moduleId: z.string().min(1),
});

export async function GET() {
  try {
    const session = await getSession();
    const userId = session?.user?.id;

    const paths = await prisma.learningPath.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        _count: { select: { enrollments: true } },
        enrollments: userId ? { where: { userId } } : false,
      },
    });

    const data = paths.map((p) => {
      const enrollment = Array.isArray(p.enrollments) && p.enrollments[0] ? p.enrollments[0] : null;
      return {
        id: p.id,
        slug: p.slug,
        title: p.title,
        description: p.description,
        category: p.category,
        difficulty: p.difficulty,
        hours: p.hours,
        modules: Array.isArray(p.modules) ? p.modules : [],
        enrollmentCount: p._count.enrollments,
        enrollment,
      };
    });

    return NextResponse.json({ data });
  } catch (error) {
    console.error("GET /api/v1/learning error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to load roadmaps" } },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in to enroll in roadmaps." } },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = enrollSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid pathId" } }, { status: 400 });
    }

    const enrollment = await prisma.learningEnrollment.upsert({
      where: { userId_pathId: { userId: session.user.id, pathId: parsed.data.pathId } },
      update: {},
      create: { userId: session.user.id, pathId: parsed.data.pathId, progress: 0, completedModules: [] },
    });

    return NextResponse.json({ data: enrollment }, { status: 201 });
  } catch (error) {
    console.error("POST /api/v1/learning error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to enroll" } },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in to save progress." } },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = progressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid progress payload" } }, { status: 400 });
    }

    const path = await prisma.learningPath.findUnique({ where: { id: parsed.data.pathId } });
    if (!path) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Roadmap not found" } }, { status: 404 });
    }

    const modules = Array.isArray(path.modules) ? (path.modules as Array<{ id: string }>) : [];
    const existing = await prisma.learningEnrollment.findUnique({
      where: { userId_pathId: { userId: session.user.id, pathId: path.id } },
    });

    const currentCompleted = existing?.completedModules || [];
    const nextCompleted = currentCompleted.includes(parsed.data.moduleId)
      ? currentCompleted.filter((m) => m !== parsed.data.moduleId)
      : [...currentCompleted, parsed.data.moduleId];

    const progress =
      modules.length > 0 ? Math.round((nextCompleted.length / modules.length) * 100) : 0;
    const status = progress >= 100 ? "COMPLETED" : "ENROLLED";

    const updated = await prisma.learningEnrollment.upsert({
      where: { userId_pathId: { userId: session.user.id, pathId: path.id } },
      update: { completedModules: nextCompleted, progress, status },
      create: {
        userId: session.user.id,
        pathId: path.id,
        completedModules: nextCompleted,
        progress,
        status,
      },
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error("PATCH /api/v1/learning error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to update progress" } },
      { status: 500 }
    );
  }
}

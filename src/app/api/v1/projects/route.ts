import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";

const createProjectSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().min(15).max(4000),
  goals: z.string().max(1500).optional().nullable(),
  stack: z.array(z.string().min(1)).min(1).max(8),
  roles: z.array(z.string().min(1)).default([]),
  status: z.enum(["RECRUITING", "ACTIVE", "SHIPPED"]).default("RECRUITING"),
  repoLink: z.string().url().optional().nullable(),
  demoLink: z.string().url().optional().nullable(),
});

const applyProjectSchema = z.object({
  projectId: z.string().uuid(),
  role: z.string().min(2).max(80),
  message: z.string().min(10).max(1500),
});

export async function GET() {
  try {
    const projects = await prisma.project.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        members: {
          include: {
            user: { select: { id: true, name: true, image: true, profile: { select: { username: true } } } },
          },
        },
        _count: { select: { applications: true } },
      },
    });
    return NextResponse.json({ data: projects });
  } catch (error) {
    console.error("GET /api/v1/projects error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to load projects" } },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in to publish or join projects." } },
        { status: 401 }
      );
    }

    const body = await req.json();
    if (body.action === "apply") {
      const parsed = applyProjectSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message || "Invalid join request" } },
          { status: 400 }
        );
      }

      const application = await prisma.projectApplication.create({
        data: {
          projectId: parsed.data.projectId,
          userId: session.user.id,
          role: parsed.data.role.trim(),
          message: parsed.data.message.trim(),
        },
      });
      return NextResponse.json({ data: application }, { status: 201 });
    }

    const parsed = createProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message || "Invalid project fields" } },
        { status: 400 }
      );
    }

    const slug = `${parsed.data.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")}-${Date.now().toString(36).slice(-4)}`;

    const project = await prisma.project.create({
      data: {
        title: parsed.data.title.trim(),
        slug,
        description: parsed.data.description.trim(),
        goals: parsed.data.goals?.trim() || null,
        stack: parsed.data.stack,
        roles: parsed.data.roles,
        status: parsed.data.status,
        repoLink: parsed.data.repoLink || null,
        demoLink: parsed.data.demoLink || null,
        members: { create: { userId: session.user.id, role: "Owner" } },
      },
      include: {
        members: {
          include: {
            user: { select: { id: true, name: true, image: true, profile: { select: { username: true } } } },
          },
        },
      },
    });

    return NextResponse.json({ data: project }, { status: 201 });
  } catch (error) {
    console.error("POST /api/v1/projects error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to save project" } },
      { status: 500 }
    );
  }
}

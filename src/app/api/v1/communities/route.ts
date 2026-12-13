import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";

const createCommunitySchema = z.object({
  name: z.string().min(3).max(80),
  slug: z
    .string()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers, and hyphens"),
  description: z.string().min(10).max(1000),
  category: z.string().min(2).max(40),
  visibility: z.enum(["PUBLIC", "RESTRICTED", "PRIVATE"]).default("PUBLIC"),
  rules: z.array(z.string().max(200)).max(10).default([]),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim();
    const category = searchParams.get("category")?.trim();
    const session = await getSession();
    const userId = session?.user?.id;

    const communities = await prisma.community.findMany({
      where: {
        ...(category && category !== "ALL" ? { category } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { slug: { contains: q, mode: "insensitive" } },
                { description: { contains: q, mode: "insensitive" } },
                { category: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: [{ lastActivityAt: "desc" }, { createdAt: "desc" }],
      include: {
        _count: { select: { members: true, posts: true } },
        members: userId ? { where: { userId }, select: { role: true } } : false,
      },
    });

    const data = communities.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      category: c.category,
      visibility: c.visibility,
      rules: c.rules,
      lastActivityAt: c.lastActivityAt,
      createdAt: c.createdAt,
      memberCount: c._count.members,
      postCount: c._count.posts,
      membershipRole: Array.isArray(c.members) && c.members[0] ? c.members[0].role : null,
    }));

    return NextResponse.json({ data });
  } catch (error) {
    console.error("GET /api/v1/communities error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to load communities" } },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in to create a community." } },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = createCommunitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message || "Invalid community details",
          },
        },
        { status: 400 }
      );
    }

    const existing = await prisma.community.findUnique({
      where: { slug: parsed.data.slug },
    });
    if (existing) {
      return NextResponse.json(
        { error: { code: "CONFLICT", message: "That community slug is already taken." } },
        { status: 409 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const comm = await tx.community.create({
        data: {
          name: parsed.data.name.trim(),
          slug: parsed.data.slug.trim(),
          description: parsed.data.description.trim(),
          category: parsed.data.category.trim(),
          visibility: parsed.data.visibility,
          rules: parsed.data.rules,
        },
      });
      await tx.communityMembership.create({
        data: {
          userId: session.user.id,
          communityId: comm.id,
          role: "OWNER",
        },
      });
      await tx.communityModerator.create({
        data: {
          userId: session.user.id,
          communityId: comm.id,
        },
      });
      return comm;
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/v1/communities error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to create community" } },
      { status: 500 }
    );
  }
}

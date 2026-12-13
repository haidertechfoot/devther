import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";

const createPostSchema = z.object({
  title: z.string().min(3).max(200),
  content: z.string().min(5).max(10000),
  type: z
    .enum(["DISCUSSION", "SHOWCASE", "ANNOUNCEMENT", "RESOURCE", "CAREER"])
    .default("DISCUSSION"),
  communityId: z.string().uuid().optional().nullable(),
  tags: z.array(z.string().min(1).max(32)).max(8).default([]),
  codeSnippet: z.string().max(8000).optional().nullable(),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const mode = searchParams.get("mode") || "latest";
    const communitySlug = searchParams.get("community");
    const tag = searchParams.get("tag");
    const session = await getSession();
    const userId = session?.user?.id;

    const posts = await prisma.post.findMany({
      where: {
        ...(communitySlug ? { community: { slug: communitySlug } } : {}),
        ...(tag ? { tags: { has: tag } } : {}),
      },
      orderBy:
        mode === "top"
          ? [{ votes: { _count: "desc" } }, { createdAt: "desc" }]
          : [{ isPinned: "desc" }, { createdAt: "desc" }],
      take: 30,
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
            profile: { select: { username: true, headline: true, status: true } },
          },
        },
        community: {
          select: { id: true, name: true, slug: true },
        },
        votes: { select: { userId: true, value: true } },
        bookmarks: userId ? { where: { userId }, select: { userId: true } } : false,
        _count: { select: { comments: true } },
        question: { select: { id: true, acceptedAnswerId: true } },
      },
    });

    const data = posts.map((post) => {
      const score = post.votes.reduce((sum, v) => sum + v.value, 0);
      const userVote = userId
        ? post.votes.find((v) => v.userId === userId)?.value || 0
        : 0;
      const isBookmarked =
        Array.isArray(post.bookmarks) && post.bookmarks.length > 0;
      return {
        id: post.id,
        type: post.type,
        title: post.title,
        content: post.content,
        codeSnippet: post.codeSnippet,
        tags: post.tags,
        isPinned: post.isPinned,
        createdAt: post.createdAt,
        author: post.author,
        community: post.community,
        score,
        userVote,
        isBookmarked,
        commentCount: post._count.comments,
        question: post.question,
      };
    });

    return NextResponse.json({ data });
  } catch (error) {
    console.error("GET /api/v1/posts error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to load feed" } },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in to publish." } },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = createPostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message || "Invalid post data",
          },
        },
        { status: 400 }
      );
    }

    if (parsed.data.communityId) {
      const community = await prisma.community.findUnique({
        where: { id: parsed.data.communityId },
      });
      if (!community) {
        return NextResponse.json(
          { error: { code: "NOT_FOUND", message: "Community not found" } },
          { status: 404 }
        );
      }
      if (community.visibility !== "PUBLIC") {
        const membership = await prisma.communityMembership.findUnique({
          where: {
            userId_communityId: {
              userId: session.user.id,
              communityId: community.id,
            },
          },
        });
        if (!membership || membership.role === "PENDING") {
          return NextResponse.json(
            {
              error: {
                code: "FORBIDDEN",
                message: "Join this community before posting.",
              },
            },
            { status: 403 }
          );
        }
      }
    }

    const post = await prisma.$transaction(async (tx) => {
      const created = await tx.post.create({
        data: {
          authorId: session.user.id,
          communityId: parsed.data.communityId || null,
          type: parsed.data.type,
          title: parsed.data.title.trim(),
          content: parsed.data.content.trim(),
          codeSnippet: parsed.data.codeSnippet || null,
          tags: parsed.data.tags.map((t) => t.replace(/^#/, "").trim()).filter(Boolean),
        },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              image: true,
              profile: { select: { username: true, headline: true, status: true } },
            },
          },
          community: { select: { id: true, name: true, slug: true } },
        },
      });

      if (parsed.data.communityId) {
        await tx.community.update({
          where: { id: parsed.data.communityId },
          data: { lastActivityAt: new Date() },
        });
      }

      return created;
    });

    return NextResponse.json({ data: post }, { status: 201 });
  } catch (error) {
    console.error("POST /api/v1/posts error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to create post" } },
      { status: 500 }
    );
  }
}

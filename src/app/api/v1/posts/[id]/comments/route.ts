import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";

const commentSchema = z.object({
  content: z.string().min(1).max(3000),
  parentId: z.string().uuid().optional().nullable(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: postId } = await context.params;
  const comments = await prisma.comment.findMany({
    where: { postId },
    orderBy: { createdAt: "asc" },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          image: true,
          profile: { select: { username: true } },
        },
      },
    },
  });
  return NextResponse.json({ data: comments });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in to comment." } },
        { status: 401 }
      );
    }

    const { id: postId } = await context.params;
    const body = await req.json();
    const parsed = commentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Comment cannot be empty." } },
        { status: 400 }
      );
    }

    const post = await prisma.post.findUnique({ where: { id: postId } });
    if (!post) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Post not found" } },
        { status: 404 }
      );
    }

    const comment = await prisma.comment.create({
      data: {
        postId,
        authorId: session.user.id,
        parentId: parsed.data.parentId || null,
        content: parsed.data.content.trim(),
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
            profile: { select: { username: true } },
          },
        },
      },
    });

    if (post.authorId !== session.user.id) {
      await prisma.notification.create({
        data: {
          userId: post.authorId,
          type: "COMMENT",
          title: "New reply on your post",
          content: `${session.user.name} commented on "${post.title}"`,
          link: `/feed?highlight=${post.id}`,
        },
      });
    }

    return NextResponse.json({ data: comment }, { status: 201 });
  } catch (error) {
    console.error("POST /api/v1/posts/[id]/comments error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to post comment" } },
      { status: 500 }
    );
  }
}

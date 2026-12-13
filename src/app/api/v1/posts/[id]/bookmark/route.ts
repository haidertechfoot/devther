import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in to bookmark." } },
        { status: 401 }
      );
    }

    const { id: postId } = await context.params;
    const existing = await prisma.bookmark.findUnique({
      where: { userId_postId: { userId: session.user.id, postId } },
    });

    let isBookmarked = false;
    if (existing) {
      await prisma.bookmark.delete({
        where: { userId_postId: { userId: session.user.id, postId } },
      });
    } else {
      await prisma.bookmark.create({
        data: { userId: session.user.id, postId },
      });
      isBookmarked = true;
    }

    return NextResponse.json({ data: { isBookmarked } });
  } catch (error) {
    console.error("POST /api/v1/posts/[id]/bookmark error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to update bookmark" } },
      { status: 500 }
    );
  }
}

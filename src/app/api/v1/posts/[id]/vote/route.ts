import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";

const voteSchema = z.object({
  value: z.union([z.literal(1), z.literal(-1)]).default(1),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in to vote." } },
        { status: 401 }
      );
    }

    const { id: postId } = await context.params;
    const body = await req.json().catch(() => ({ value: 1 }));
    const parsed = voteSchema.safeParse(body);
    const value = parsed.success ? parsed.data.value : 1;

    const existing = await prisma.postVote.findUnique({
      where: { userId_postId: { userId: session.user.id, postId } },
    });

    let userVote: number = value;
    if (existing && existing.value === value) {
      await prisma.postVote.delete({
        where: { userId_postId: { userId: session.user.id, postId } },
      });
      userVote = 0;
    } else if (existing) {
      await prisma.postVote.update({
        where: { userId_postId: { userId: session.user.id, postId } },
        data: { value },
      });
    } else {
      await prisma.postVote.create({
        data: { userId: session.user.id, postId, value },
      });
    }

    const votes = await prisma.postVote.findMany({
      where: { postId },
      select: { value: true },
    });
    const score = votes.reduce((s, v) => s + v.value, 0);

    return NextResponse.json({ data: { score, userVote } });
  } catch (error) {
    console.error("POST /api/v1/posts/[id]/vote error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to vote" } },
      { status: 500 }
    );
  }
}

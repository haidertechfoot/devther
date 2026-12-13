import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";

const createQuestionSchema = z.object({
  title: z.string().min(8).max(220),
  content: z.string().min(15).max(10000),
  codeSnippet: z.string().max(8000).optional().nullable(),
  expectedBehavior: z.string().max(2000).optional().nullable(),
  actualBehavior: z.string().max(2000).optional().nullable(),
  tags: z.array(z.string().min(1).max(32)).min(1).max(6),
  communityId: z.string().uuid().optional().nullable(),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const filter = searchParams.get("filter") || "all";
    const q = searchParams.get("q")?.trim();
    const session = await getSession();
    const userId = session?.user?.id;

    const questions = await prisma.question.findMany({
      where: {
        ...(filter === "unanswered" ? { answers: { none: {} } } : {}),
        ...(filter === "solved" ? { acceptedAnswerId: { not: null } } : {}),
        ...(q
          ? {
              post: {
                OR: [
                  { title: { contains: q, mode: "insensitive" } },
                  { content: { contains: q, mode: "insensitive" } },
                  { tags: { has: q } },
                ],
              },
            }
          : {}),
      },
      orderBy: { post: { createdAt: "desc" } },
      take: 40,
      include: {
        post: {
          include: {
            votes: { select: { userId: true, value: true } },
            community: { select: { name: true, slug: true } },
          },
        },
        author: {
          select: {
            id: true,
            name: true,
            image: true,
            profile: { select: { username: true, headline: true } },
          },
        },
        _count: { select: { answers: true } },
      },
    });

    const data = questions.map((item) => ({
      id: item.id,
      postId: item.postId,
      title: item.post.title,
      content: item.post.content,
      codeSnippet: item.post.codeSnippet,
      tags: item.post.tags,
      createdAt: item.post.createdAt,
      community: item.post.community,
      author: item.author,
      acceptedAnswerId: item.acceptedAnswerId,
      answerCount: item._count.answers,
      score: item.post.votes.reduce((s, v) => s + v.value, 0),
      userVote: userId
        ? item.post.votes.find((v) => v.userId === userId)?.value || 0
        : 0,
    }));

    return NextResponse.json({ data });
  } catch (error) {
    console.error("GET /api/v1/questions error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to load questions" } },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in to ask a question." } },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = createQuestionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message || "Invalid question fields",
          },
        },
        { status: 400 }
      );
    }

    const question = await prisma.$transaction(async (tx) => {
      const post = await tx.post.create({
        data: {
          authorId: session.user.id,
          communityId: parsed.data.communityId || null,
          type: "QUESTION",
          title: parsed.data.title.trim(),
          content: parsed.data.content.trim(),
          codeSnippet: parsed.data.codeSnippet || null,
          tags: parsed.data.tags.map((t) => t.replace(/^#/, "").trim()).filter(Boolean),
        },
      });

      return tx.question.create({
        data: {
          postId: post.id,
          authorId: session.user.id,
          expectedBehavior: parsed.data.expectedBehavior || null,
          actualBehavior: parsed.data.actualBehavior || null,
        },
        include: { post: true },
      });
    });

    return NextResponse.json({ data: question }, { status: 201 });
  } catch (error) {
    console.error("POST /api/v1/questions error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to publish question" } },
      { status: 500 }
    );
  }
}

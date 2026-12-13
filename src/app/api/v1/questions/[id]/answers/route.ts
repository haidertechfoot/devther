import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";

const answerSchema = z.object({
  content: z.string().min(10).max(10000),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in to submit an answer." } },
        { status: 401 }
      );
    }

    const { id: questionId } = await context.params;
    const body = await req.json();
    const parsed = answerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Answer must be at least 10 characters." } },
        { status: 400 }
      );
    }

    const question = await prisma.question.findUnique({
      where: { id: questionId },
      include: { post: { select: { title: true } } },
    });
    if (!question) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Question not found" } },
        { status: 404 }
      );
    }

    const answer = await prisma.answer.create({
      data: {
        questionId,
        authorId: session.user.id,
        content: parsed.data.content.trim(),
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
            profile: { select: { username: true, headline: true } },
          },
        },
      },
    });

    if (question.authorId !== session.user.id) {
      await prisma.notification.create({
        data: {
          userId: question.authorId,
          type: "ANSWER",
          title: "New answer to your question",
          content: `${session.user.name} answered "${question.post.title}"`,
          link: `/questions/${question.id}`,
        },
      });
    }

    return NextResponse.json({ data: answer }, { status: 201 });
  } catch (error) {
    console.error("POST answer error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to post answer" } },
      { status: 500 }
    );
  }
}

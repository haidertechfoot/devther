import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";

const acceptSchema = z.object({
  answerId: z.string().uuid(),
});

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Unauthorized" } },
        { status: 401 }
      );
    }

    const { id: questionId } = await context.params;
    const body = await req.json();
    const parsed = acceptSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Valid answerId is required" } },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const question = await tx.question.findUnique({ where: { id: questionId } });
      if (!question) {
        return { error: "NOT_FOUND" as const };
      }
      if (question.authorId !== session.user.id) {
        return { error: "FORBIDDEN" as const };
      }

      const answer = await tx.answer.findFirst({
        where: { id: parsed.data.answerId, questionId },
      });
      if (!answer) {
        return { error: "ANSWER_NOT_FOUND" as const };
      }

      await tx.answer.updateMany({
        where: { questionId, isAccepted: true },
        data: { isAccepted: false },
      });

      await tx.answer.update({
        where: { id: answer.id },
        data: { isAccepted: true },
      });

      const updated = await tx.question.update({
        where: { id: questionId },
        data: { acceptedAnswerId: answer.id },
      });

      return { data: updated };
    });

    if ("error" in result) {
      if (result.error === "FORBIDDEN") {
        return NextResponse.json(
          { error: { code: "FORBIDDEN", message: "Only the question author can accept an answer." } },
          { status: 403 }
        );
      }
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Question or answer not found." } },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: result.data });
  } catch (error) {
    console.error("PUT accept answer error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to accept answer" } },
      { status: 500 }
    );
  }
}

import { Suspense } from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";
import { QuestionDetailClient } from "./question-detail-client";

async function QuestionDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [session, question] = await Promise.all([
    getSession(),
    prisma.question.findUnique({
      where: { id },
      include: {
        post: true,
        author: {
          select: { name: true, profile: { select: { username: true } } },
        },
        answers: {
          orderBy: [{ isAccepted: "desc" }, { createdAt: "asc" }],
          include: {
            author: {
              select: {
                id: true,
                name: true,
                profile: { select: { username: true, headline: true } },
              },
            },
          },
        },
      },
    }),
  ]);

  if (!question) notFound();

  return (
    <QuestionDetailClient
      currentUserId={session?.user?.id || null}
      question={{
        id: question.id,
        authorId: question.authorId,
        title: question.post.title,
        content: question.post.content,
        codeSnippet: question.post.codeSnippet,
        expectedBehavior: question.expectedBehavior,
        actualBehavior: question.actualBehavior,
        tags: question.post.tags,
        createdAt: question.post.createdAt.toISOString(),
        acceptedAnswerId: question.acceptedAnswerId,
        authorName: question.author.name,
        authorUsername: question.author.profile?.username || null,
        answers: question.answers.map((a) => ({
          id: a.id,
          content: a.content,
          isAccepted: a.isAccepted,
          createdAt: a.createdAt.toISOString(),
          author: a.author,
        })),
      }}
    />
  );
}

export default function QuestionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-72 rounded-2xl bg-muted/40 animate-pulse" />}>
      <QuestionDetailLoader params={params} />
    </Suspense>
  );
}

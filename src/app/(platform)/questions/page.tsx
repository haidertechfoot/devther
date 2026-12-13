import { Suspense } from "react";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";
import { QuestionsClient, QuestionListItem } from "./questions-client";

export const metadata = {
  title: "Technical Q&A",
  description: "Ask technical questions, share reproducible snippets, and get accepted answers.",
};

async function QuestionsLoader() {
  const session = await getSession();
  const questions = await prisma.question.findMany({
    orderBy: { post: { createdAt: "desc" } },
    take: 40,
    include: {
      post: {
        include: {
          votes: { select: { value: true } },
          community: { select: { name: true, slug: true } },
        },
      },
      author: {
        select: {
          id: true,
          name: true,
          profile: { select: { username: true } },
        },
      },
      _count: { select: { answers: true } },
    },
  });

  const items: QuestionListItem[] = questions.map((q) => ({
    id: q.id,
    postId: q.postId,
    title: q.post.title,
    content: q.post.content,
    tags: q.post.tags,
    createdAt: q.post.createdAt.toISOString(),
    acceptedAnswerId: q.acceptedAnswerId,
    answerCount: q._count.answers,
    score: q.post.votes.reduce((s, v) => s + v.value, 0),
    author: q.author,
    community: q.post.community,
  }));

  return (
    <QuestionsClient
      initialQuestions={items}
      isAuthenticated={Boolean(session?.user?.id)}
    />
  );
}

export default function QuestionsPage() {
  return (
    <Suspense fallback={<div className="h-64 rounded-2xl bg-muted/40 animate-pulse" />}>
      <QuestionsLoader />
    </Suspense>
  );
}

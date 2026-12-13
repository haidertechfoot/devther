import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";
import { LearningDetailClient } from "./learning-detail-client";
import type { RoadmapModule } from "../learning-client";

async function RoadmapDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await getSession();
  const userId = session?.user?.id;

  const path = await prisma.learningPath.findUnique({
    where: { slug },
    include: {
      enrollments: userId ? { where: { userId } } : false,
    },
  });

  if (!path) notFound();

  const enrollment =
    Array.isArray(path.enrollments) && path.enrollments[0]
      ? path.enrollments[0]
      : null;

  return (
    <div className="space-y-6">
      <Link
        href="/learning"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        All roadmaps
      </Link>
      <LearningDetailClient
        path={{
          id: path.id,
          slug: path.slug,
          title: path.title,
          description: path.description,
          category: path.category,
          difficulty: path.difficulty,
          hours: path.hours,
          modules: Array.isArray(path.modules)
            ? (path.modules as unknown as RoadmapModule[])
            : [],
        }}
        initialCompleted={enrollment?.completedModules || []}
        initialProgress={enrollment?.progress || 0}
        isAuthenticated={Boolean(userId)}
      />
    </div>
  );
}

export default function LearningDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-64 rounded-2xl bg-muted/40 animate-pulse" />}>
      <RoadmapDetailLoader params={params} />
    </Suspense>
  );
}

import { Suspense } from "react";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";
import { LearningClient, LearningPathItem, RoadmapModule } from "./learning-client";

export const metadata = {
  title: "Learning Roadmaps",
  description: "Structured engineering and career roadmaps with interactive module tracking.",
};

async function LearningLoader() {
  const session = await getSession();
  const userId = session?.user?.id;

  const paths = await prisma.learningPath.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      _count: { select: { enrollments: true } },
      enrollments: userId ? { where: { userId } } : false,
    },
  });

  const items: LearningPathItem[] = paths.map((p) => {
    const enrollment =
      Array.isArray(p.enrollments) && p.enrollments[0] ? p.enrollments[0] : null;
    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      description: p.description,
      category: p.category,
      difficulty: p.difficulty,
      hours: p.hours,
      modules: Array.isArray(p.modules)
        ? (p.modules as unknown as RoadmapModule[])
        : [],
      enrollmentCount: p._count.enrollments,
      enrollment: enrollment
        ? {
            progress: enrollment.progress,
            completedModules: enrollment.completedModules,
            status: enrollment.status,
          }
        : null,
    };
  });

  return (
    <LearningClient
      initialPaths={items}
      isAuthenticated={Boolean(userId)}
    />
  );
}

export default function LearningPage() {
  return (
    <Suspense fallback={<div className="h-64 rounded-2xl bg-muted/40 animate-pulse" />}>
      <LearningLoader />
    </Suspense>
  );
}

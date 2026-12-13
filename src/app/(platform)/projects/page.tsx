import { Suspense } from "react";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";
import { ProjectsClient } from "./projects-client";

export const metadata = {
  title: "Projects",
  description: "Collaborative software projects and open-source teams.",
};

async function ProjectsLoader() {
  const session = await getSession();
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      members: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              profile: { select: { username: true } },
            },
          },
        },
      },
    },
  });

  return (
    <ProjectsClient
      initialProjects={projects}
      isAuthenticated={Boolean(session?.user?.id)}
    />
  );
}

export default function ProjectsPage() {
  return (
    <Suspense fallback={<div className="h-64 rounded-2xl bg-muted/40 animate-pulse" />}>
      <ProjectsLoader />
    </Suspense>
  );
}

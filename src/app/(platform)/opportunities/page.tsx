import { Suspense } from "react";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";
import { OpportunitiesClient, JobCardItem } from "./opportunities-client";

export const metadata = {
  title: "Opportunities",
  description: "Verified internships, graduate positions, and software engineering jobs.",
};

async function JobsLoader() {
  const session = await getSession();
  const userId = session?.user?.id;

  const jobs = await prisma.job.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { createdAt: "desc" },
    include: {
      organization: { select: { id: true, name: true, slug: true, verified: true } },
      savedBy: userId ? { where: { userId }, select: { userId: true } } : false,
      applications: userId
        ? { where: { userId }, select: { id: true, status: true } }
        : false,
    },
  });

  const items: JobCardItem[] = jobs.map((j) => ({
    id: j.id,
    slug: j.slug,
    title: j.title,
    description: j.description,
    type: j.type,
    seniority: j.seniority,
    workMode: j.workMode,
    location: j.location,
    salaryRange: j.salaryRange,
    skills: j.skills,
    createdAt: j.createdAt.toISOString(),
    organization: j.organization,
    isSaved: Array.isArray(j.savedBy) && j.savedBy.length > 0,
    userApplication:
      Array.isArray(j.applications) && j.applications[0] ? j.applications[0] : null,
  }));

  return (
    <OpportunitiesClient
      initialJobs={items}
      isAuthenticated={Boolean(userId)}
    />
  );
}

export default function OpportunitiesPage() {
  return (
    <Suspense fallback={<div className="h-64 rounded-2xl bg-muted/40 animate-pulse" />}>
      <JobsLoader />
    </Suspense>
  );
}

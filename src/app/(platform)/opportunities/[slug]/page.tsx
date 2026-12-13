import { Suspense } from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";
import { JobDetailClient } from "./job-detail-client";

async function JobDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [session, job] = await Promise.all([
    getSession(),
    prisma.job.findUnique({
      where: { slug },
      include: {
        organization: {
          select: { name: true, website: true, bio: true, verified: true },
        },
      },
    }),
  ]);

  if (!job) notFound();

  const existingApp = session?.user?.id
    ? await prisma.application.findUnique({
        where: { jobId_userId: { jobId: job.id, userId: session.user.id } },
        select: { id: true, status: true, createdAt: true },
      })
    : null;

  return (
    <JobDetailClient
      job={{
        id: job.id,
        slug: job.slug,
        title: job.title,
        description: job.description,
        responsibilities: job.responsibilities,
        requirements: job.requirements,
        type: job.type,
        seniority: job.seniority,
        workMode: job.workMode,
        location: job.location,
        salaryRange: job.salaryRange,
        skills: job.skills,
        externalUrl: job.externalUrl,
        organization: job.organization,
      }}
      initialApplication={
        existingApp
          ? {
              id: existingApp.id,
              status: existingApp.status,
              createdAt: existingApp.createdAt.toISOString(),
            }
          : null
      }
      isAuthenticated={Boolean(session?.user?.id)}
    />
  );
}

export default function JobDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-72 rounded-2xl bg-muted/40 animate-pulse" />}>
      <JobDetailLoader params={params} />
    </Suspense>
  );
}

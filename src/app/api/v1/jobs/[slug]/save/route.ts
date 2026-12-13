import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";

export async function POST(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in to save jobs." } },
        { status: 401 }
      );
    }

    const { slug } = await context.params;
    const job = await prisma.job.findUnique({ where: { slug } });
    if (!job) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Job not found" } },
        { status: 404 }
      );
    }

    const existing = await prisma.savedJob.findUnique({
      where: { userId_jobId: { userId: session.user.id, jobId: job.id } },
    });

    let isSaved = false;
    if (existing) {
      await prisma.savedJob.delete({
        where: { userId_jobId: { userId: session.user.id, jobId: job.id } },
      });
    } else {
      await prisma.savedJob.create({
        data: { userId: session.user.id, jobId: job.id },
      });
      isSaved = true;
    }

    return NextResponse.json({ data: { isSaved } });
  } catch (error) {
    console.error("POST save job error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to toggle save" } },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";

const createJobSchema = z.object({
  organizationId: z.string().uuid().optional(),
  organizationName: z.string().min(2).max(100).optional(),
  title: z.string().min(3).max(160),
  description: z.string().min(20).max(8000),
  type: z.enum(["FULL_TIME", "INTERNSHIP", "PART_TIME", "CONTRACT", "GRADUATE"]),
  seniority: z.enum(["INTERN", "JUNIOR", "MID", "SENIOR"]).default("JUNIOR"),
  workMode: z.enum(["REMOTE", "HYBRID", "ONSITE"]).default("REMOTE"),
  location: z.string().min(2).max(120),
  salaryRange: z.string().max(80).optional().nullable(),
  skills: z.array(z.string()).default([]),
  externalUrl: z.string().url().optional().nullable(),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim();
    const type = searchParams.get("type")?.trim();
    const workMode = searchParams.get("workMode")?.trim();
    const session = await getSession();
    const userId = session?.user?.id;

    const jobs = await prisma.job.findMany({
      where: {
        status: "PUBLISHED",
        ...(type && type !== "ALL" ? { type } : {}),
        ...(workMode && workMode !== "ALL" ? { workMode } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: "insensitive" } },
                { description: { contains: q, mode: "insensitive" } },
                { location: { contains: q, mode: "insensitive" } },
                { organization: { name: { contains: q, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      include: {
        organization: { select: { id: true, name: true, slug: true, verified: true } },
        savedBy: userId ? { where: { userId }, select: { userId: true } } : false,
        applications: userId ? { where: { userId }, select: { id: true, status: true } } : false,
        _count: { select: { applications: true } },
      },
    });

    const data = jobs.map((j) => ({
      id: j.id,
      slug: j.slug,
      title: j.title,
      description: j.description,
      type: j.type,
      seniority: j.seniority,
      workMode: j.workMode,
      location: j.location,
      salaryRange: j.salaryRange,
      isRemote: j.isRemote,
      skills: j.skills,
      externalUrl: j.externalUrl,
      createdAt: j.createdAt,
      organization: j.organization,
      isSaved: Array.isArray(j.savedBy) && j.savedBy.length > 0,
      userApplication: Array.isArray(j.applications) && j.applications[0] ? j.applications[0] : null,
      applicationCount: j._count.applications,
    }));

    return NextResponse.json({ data });
  } catch (error) {
    console.error("GET /api/v1/jobs error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to load opportunities" } },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in to publish an opportunity." } },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = createJobSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message || "Invalid job data" } },
        { status: 400 }
      );
    }

    let orgId = parsed.data.organizationId;

    if (orgId) {
      const membership = await prisma.organizationMembership.findUnique({
        where: { userId_organizationId: { userId: session.user.id, organizationId: orgId } },
      });
      if (!membership || !["ADMIN", "RECRUITER"].includes(membership.role)) {
        return NextResponse.json(
          { error: { code: "FORBIDDEN", message: "You are not authorized to post for this organization." } },
          { status: 403 }
        );
      }
    } else {
      const orgName = parsed.data.organizationName?.trim();
      if (!orgName) {
        return NextResponse.json(
          { error: { code: "VALIDATION_ERROR", message: "Organization name is required." } },
          { status: 400 }
        );
      }
      const slugBase = orgName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const existingOrg = await prisma.organization.findFirst({
        where: { OR: [{ name: orgName }, { slug: slugBase }] },
      });
      if (existingOrg) {
        const mem = await prisma.organizationMembership.findUnique({
          where: { userId_organizationId: { userId: session.user.id, organizationId: existingOrg.id } },
        });
        if (!mem) {
          return NextResponse.json(
            { error: { code: "FORBIDDEN", message: "Organization exists and requires membership to post." } },
            { status: 403 }
          );
        }
        orgId = existingOrg.id;
      } else {
        const newOrg = await prisma.organization.create({
          data: {
            name: orgName,
            slug: `${slugBase}-${Date.now().toString(36).slice(-4)}`,
            verified: false,
            members: { create: { userId: session.user.id, role: "ADMIN" } },
          },
        });
        orgId = newOrg.id;
      }
    }

    const jobSlug = `${parsed.data.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")}-${Date.now().toString(36).slice(-5)}`;

    const job = await prisma.job.create({
      data: {
        organizationId: orgId,
        title: parsed.data.title.trim(),
        slug: jobSlug,
        description: parsed.data.description.trim(),
        type: parsed.data.type,
        seniority: parsed.data.seniority,
        workMode: parsed.data.workMode,
        location: parsed.data.location.trim(),
        salaryRange: parsed.data.salaryRange || null,
        isRemote: parsed.data.workMode === "REMOTE",
        skills: parsed.data.skills,
        externalUrl: parsed.data.externalUrl || null,
      },
      include: {
        organization: { select: { id: true, name: true, slug: true, verified: true } },
      },
    });

    return NextResponse.json({ data: job }, { status: 201 });
  } catch (error) {
    console.error("POST /api/v1/jobs error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to publish opportunity" } },
      { status: 500 }
    );
  }
}

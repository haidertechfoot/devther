import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";

async function isModeratorOrAdmin(userId: string) {
  const roles = await prisma.userRole.findMany({
    where: { userId },
    select: { role: { select: { name: true } } },
  });
  return roles.some((r) =>
    ["PLATFORM_ADMIN", "SUPER_ADMIN", "COMMUNITY_MOD"].includes(r.role.name)
  );
}

const resolveSchema = z.object({
  actionType: z.enum(["RESOLVE_REPORT", "VERIFY_ORG", "VERIFY_UNI"]),
  id: z.string().uuid(),
  status: z.enum(["RESOLVED", "DISMISSED"]).optional(),
  note: z.string().max(500).optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session?.user?.id || !(await isModeratorOrAdmin(session.user.id))) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Admin access required." } }, { status: 403 });
  }

  const [reports, pendingOrgs, pendingUnis, auditLogs, counts] = await Promise.all([
    prisma.report.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { reporter: { select: { name: true, email: true } } },
    }),
    prisma.organization.findMany({ where: { verified: false }, take: 20 }),
    prisma.university.findMany({ where: { verified: false }, take: 20 }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 25 }),
    Promise.all([
      prisma.user.count(),
      prisma.post.count(),
      prisma.job.count({ where: { status: "PUBLISHED" } }),
      prisma.report.count({ where: { status: "PENDING" } }),
    ]),
  ]);

  return NextResponse.json({
    data: {
      metrics: {
        users: counts[0],
        posts: counts[1],
        jobs: counts[2],
        pendingReports: counts[3],
      },
      reports,
      pendingOrgs,
      pendingUnis,
      auditLogs,
    },
  });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session?.user?.id || !(await isModeratorOrAdmin(session.user.id))) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Admin access required." } }, { status: 403 });
  }

  const body = await req.json();
  const parsed = resolveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid admin action" } }, { status: 400 });
  }

  if (parsed.data.actionType === "RESOLVE_REPORT") {
    await prisma.$transaction(async (tx) => {
      await tx.report.update({
        where: { id: parsed.data.id },
        data: {
          status: parsed.data.status || "RESOLVED",
          resolutionNote: parsed.data.note || null,
          resolvedById: session.user.id,
          resolvedAt: new Date(),
        },
      });
      await tx.auditLog.create({
        data: {
          userId: session.user.id,
          action: `REPORT_${parsed.data.status || "RESOLVED"}`,
          entity: "Report",
          entityId: parsed.data.id,
          metadata: { note: parsed.data.note || null },
        },
      });
    });
  } else if (parsed.data.actionType === "VERIFY_ORG") {
    await prisma.$transaction(async (tx) => {
      await tx.organization.update({
        where: { id: parsed.data.id },
        data: { verified: true },
      });
      await tx.auditLog.create({
        data: {
          userId: session.user.id,
          action: "ORGANIZATION_VERIFIED",
          entity: "Organization",
          entityId: parsed.data.id,
        },
      });
    });
  } else if (parsed.data.actionType === "VERIFY_UNI") {
    await prisma.$transaction(async (tx) => {
      await tx.university.update({
        where: { id: parsed.data.id },
        data: { verified: true },
      });
      await tx.auditLog.create({
        data: {
          userId: session.user.id,
          action: "UNIVERSITY_VERIFIED",
          entity: "University",
          entityId: parsed.data.id,
        },
      });
    });
  }

  return NextResponse.json({ data: { ok: true } });
}

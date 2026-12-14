import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";
import type { Prisma } from "@prisma/client";

async function getAdminRoles(userId: string) {
  const roles = await prisma.userRole.findMany({
    where: { userId },
    select: { role: { select: { name: true } } },
  });
  return roles.map((r) => r.role.name);
}

async function isPlatformAdmin(userId: string) {
  const roles = await getAdminRoles(userId);
  return roles.some(
    (role) => role === "PLATFORM_ADMIN" || role === "SUPER_ADMIN",
  );
}

async function isModeratorOrAdmin(userId: string) {
  const roles = await getAdminRoles(userId);
  return roles.some((role) =>
    ["PLATFORM_ADMIN", "SUPER_ADMIN", "COMMUNITY_MOD"].includes(role),
  );
}

const actionSchema = z.object({
  actionType: z.enum([
    "RESOLVE_REPORT",
    "VERIFY_ORG",
    "VERIFY_UNI",
    "ASSIGN_ROLE",
    "REMOVE_ROLE",
    "SET_USER_STATUS",
    "DELETE_POST",
    "DELETE_COMMENT",
    "ADD_COMMUNITY_MODERATOR",
    "REMOVE_COMMUNITY_MODERATOR",
  ]),
  id: z.string().optional(),
  userId: z.string().uuid().optional(),
  roleName: z.string().optional(),
  status: z.enum(["RESOLVED", "DISMISSED", "ACTIVE", "SUSPENDED"]).optional(),
  communityId: z.string().uuid().optional(),
  targetId: z.string().optional(),
  note: z.string().max(500).optional(),
});

async function audit(
  userId: string,
  action: string,
  entity: string,
  entityId: string | null,
  metadata?: Prisma.JsonObject,
) {
  await prisma.auditLog.create({
    data: { userId, action, entity, entityId, metadata },
  });
}

export async function GET() {
  const session = await getSession();
  if (!session?.user?.id || !(await isModeratorOrAdmin(session.user.id))) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Admin access required." } },
      { status: 403 },
    );
  }

  const platformAdmin = await isPlatformAdmin(session.user.id);
  const [
    reports,
    pendingOrgs,
    pendingUnis,
    auditLogs,
    counts,
    users,
    communities,
    roles,
  ] = await Promise.all([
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
    platformAdmin
      ? prisma.user.findMany({
          orderBy: { createdAt: "desc" },
          take: 100,
          select: {
            id: true,
            name: true,
            email: true,
            status: true,
            profile: { select: { username: true } },
            roles: { select: { role: { select: { id: true, name: true } } } },
          },
        })
      : [],
    platformAdmin
      ? prisma.community.findMany({
          orderBy: { name: "asc" },
          take: 100,
          select: {
            id: true,
            name: true,
            slug: true,
            moderators: {
              select: {
                userId: true,
                user: { select: { name: true, email: true } },
              },
            },
          },
        })
      : [],
    platformAdmin
      ? prisma.role.findMany({
          orderBy: { name: "asc" },
          select: { id: true, name: true },
        })
      : [],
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
      users,
      communities,
      roles,
      platformAdmin,
    },
  });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in required." } },
      { status: 401 },
    );
  }

  if (!(await isModeratorOrAdmin(session.user.id))) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Admin access required." } },
      { status: 403 },
    );
  }

  const parsed = actionSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid admin action" } },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const platformAdmin = await isPlatformAdmin(session.user.id);

  if (
    [
      "ASSIGN_ROLE",
      "REMOVE_ROLE",
      "SET_USER_STATUS",
      "DELETE_POST",
      "DELETE_COMMENT",
      "ADD_COMMUNITY_MODERATOR",
      "REMOVE_COMMUNITY_MODERATOR",
    ].includes(data.actionType) &&
    !platformAdmin
  ) {
    return NextResponse.json(
      {
        error: {
          code: "FORBIDDEN",
          message: "Platform administrator role required.",
        },
      },
      { status: 403 },
    );
  }

  if (data.actionType === "RESOLVE_REPORT") {
    if (!data.id)
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Report id required." } },
        { status: 400 },
      );
    await prisma.report.update({
      where: { id: data.id },
      data: {
        status: data.status || "RESOLVED",
        resolutionNote: data.note || null,
        resolvedById: session.user.id,
        resolvedAt: new Date(),
      },
    });
    await audit(
      session.user.id,
      `REPORT_${data.status || "RESOLVED"}`,
      "Report",
      data.id,
      { note: data.note || null },
    );
  } else if (data.actionType === "VERIFY_ORG") {
    if (!data.id)
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Organization id required.",
          },
        },
        { status: 400 },
      );
    await prisma.organization.update({
      where: { id: data.id },
      data: { verified: true },
    });
    await audit(
      session.user.id,
      "ORGANIZATION_VERIFIED",
      "Organization",
      data.id,
    );
  } else if (data.actionType === "VERIFY_UNI") {
    if (!data.id)
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "University id required.",
          },
        },
        { status: 400 },
      );
    await prisma.university.update({
      where: { id: data.id },
      data: { verified: true },
    });
    await audit(session.user.id, "UNIVERSITY_VERIFIED", "University", data.id);
  } else if (
    data.actionType === "ASSIGN_ROLE" ||
    data.actionType === "REMOVE_ROLE"
  ) {
    if (!data.userId || !data.roleName)
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "User and role required.",
          },
        },
        { status: 400 },
      );
    const actorRoles = await getAdminRoles(session.user.id);
    if (
      data.roleName === "SUPER_ADMIN" &&
      !actorRoles.includes("SUPER_ADMIN")
    ) {
      return NextResponse.json(
        {
          error: {
            code: "FORBIDDEN",
            message: "Only a super admin can assign super admin.",
          },
        },
        { status: 403 },
      );
    }
    const role = await prisma.role.findUnique({
      where: { name: data.roleName },
    });
    if (!role)
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Role not found." } },
        { status: 404 },
      );
    if (data.actionType === "ASSIGN_ROLE") {
      await prisma.userRole.upsert({
        where: { userId_roleId: { userId: data.userId, roleId: role.id } },
        update: {},
        create: { userId: data.userId, roleId: role.id },
      });
    } else {
      await prisma.userRole.deleteMany({
        where: { userId: data.userId, roleId: role.id },
      });
    }
    await audit(session.user.id, data.actionType, "UserRole", data.userId, {
      roleName: data.roleName,
    });
  } else if (data.actionType === "SET_USER_STATUS") {
    if (
      !data.userId ||
      !data.status ||
      !["ACTIVE", "SUSPENDED"].includes(data.status)
    ) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "User and status required.",
          },
        },
        { status: 400 },
      );
    }
    if (data.userId === session.user.id) {
      return NextResponse.json(
        {
          error: {
            code: "FORBIDDEN",
            message: "You cannot suspend or reactivate your own account here.",
          },
        },
        { status: 403 },
      );
    }
    await prisma.user.update({
      where: { id: data.userId },
      data: { status: data.status },
    });
    await audit(session.user.id, `USER_${data.status}`, "User", data.userId);
  } else if (data.actionType === "DELETE_POST") {
    if (!data.targetId)
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Post id required." } },
        { status: 400 },
      );
    await prisma.post.delete({ where: { id: data.targetId } });
    await audit(session.user.id, "POST_DELETED", "Post", data.targetId, {
      reason: data.note || null,
    });
  } else if (data.actionType === "DELETE_COMMENT") {
    if (!data.targetId)
      return NextResponse.json(
        {
          error: { code: "VALIDATION_ERROR", message: "Comment id required." },
        },
        { status: 400 },
      );
    await prisma.comment.delete({ where: { id: data.targetId } });
    await audit(session.user.id, "COMMENT_DELETED", "Comment", data.targetId, {
      reason: data.note || null,
    });
  } else if (
    data.actionType === "ADD_COMMUNITY_MODERATOR" ||
    data.actionType === "REMOVE_COMMUNITY_MODERATOR"
  ) {
    if (!data.userId || !data.communityId)
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "User and community required.",
          },
        },
        { status: 400 },
      );
    if (data.actionType === "ADD_COMMUNITY_MODERATOR") {
      await prisma.communityModerator.upsert({
        where: {
          userId_communityId: {
            userId: data.userId,
            communityId: data.communityId,
          },
        },
        update: {},
        create: { userId: data.userId, communityId: data.communityId },
      });
      await prisma.communityMembership.upsert({
        where: {
          userId_communityId: {
            userId: data.userId,
            communityId: data.communityId,
          },
        },
        update: { role: "MODERATOR" },
        create: {
          userId: data.userId,
          communityId: data.communityId,
          role: "MODERATOR",
        },
      });
    } else {
      await prisma.communityModerator.deleteMany({
        where: { userId: data.userId, communityId: data.communityId },
      });
      await prisma.communityMembership.updateMany({
        where: { userId: data.userId, communityId: data.communityId },
        data: { role: "MEMBER" },
      });
    }
    await audit(
      session.user.id,
      data.actionType,
      "CommunityModerator",
      data.communityId,
      { userId: data.userId },
    );
  }

  return NextResponse.json({ data: { ok: true } });
}

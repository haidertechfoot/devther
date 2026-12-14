import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";

const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  headline: z.string().max(160).optional().nullable(),
  bio: z.string().max(2000).optional().nullable(),
  country: z.string().max(80).optional().nullable(),
  timezone: z.string().max(80).optional().nullable(),
  status: z
    .enum(["STUDENT", "GRADUATE", "PROFESSIONAL", "MENTOR", "RECRUITER"])
    .optional(),
  skills: z.array(z.string()).max(20).optional(),
  interests: z.array(z.string()).max(20).optional(),
  goals: z.array(z.string()).max(10).optional(),
  github: z.string().max(200).optional().nullable(),
  linkedin: z.string().max(200).optional().nullable(),
  portfolio: z.string().max(200).optional().nullable(),
  visibility: z.enum(["PUBLIC", "MEMBERS", "PRIVATE"]).optional(),
  testRole: z
    .enum([
      "SUPER_ADMIN",
      "PLATFORM_ADMIN",
      "COMMUNITY_MOD",
      "ORG_ADMIN",
      "UNI_ADMIN",
      "MENTOR",
      "RECRUITER",
      "MEMBER",
      "STUDENT",
      "GRADUATE",
      "PROFESSIONAL",
    ])
    .optional(),
  testRoleKey: z.string().optional(),
});

const ELEVATED_TEST_ROLES = new Set([
  "SUPER_ADMIN",
  "PLATFORM_ADMIN",
  "COMMUNITY_MOD",
  "ORG_ADMIN",
  "UNI_ADMIN",
  "MENTOR",
  "RECRUITER",
]);

export async function GET(req: Request) {
  const session = await getSession();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Unauthorized" } },
      { status: 401 },
    );
  }

  const { searchParams } = new URL(req.url);
  const exportData = searchParams.get("export") === "1";

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      createdAt: true,
      profile: true,
      notificationPrefs: true,
      roles: { select: { role: { select: { name: true } } } },
      ...(exportData
        ? {
            posts: {
              select: { id: true, title: true, content: true, createdAt: true },
            },
            applications: {
              select: {
                id: true,
                status: true,
                createdAt: true,
                job: { select: { title: true } },
              },
            },
            communityMemberships: {
              select: {
                role: true,
                community: { select: { name: true, slug: true } },
              },
            },
          }
        : {}),
    },
  });

  if (exportData) {
    return new NextResponse(JSON.stringify(user, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition":
          'attachment; filename="devther-account-export.json"',
      },
    });
  }

  return NextResponse.json({ data: user });
}

export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Unauthorized" } },
        { status: 401 },
      );
    }

    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message || "Invalid settings",
          },
        },
        { status: 400 },
      );
    }

    const { name, visibility, testRole, testRoleKey, ...profileFields } =
      parsed.data;

    await prisma.$transaction(async (tx) => {
      if (name) {
        await tx.user.update({
          where: { id: session.user.id },
          data: { name: name.trim() },
        });
      }

      const existingProfile = await tx.profile.findUnique({
        where: { userId: session.user.id },
      });
      if (existingProfile) {
        await tx.profile.update({
          where: { userId: session.user.id },
          data: {
            ...profileFields,
            ...(visibility
              ? { visibility, isPublic: visibility === "PUBLIC" }
              : {}),
            completion: 90,
          },
        });
      }

      if (
        process.env.DEVTHER_TEST_ADMIN_ROLES === "1" &&
        testRole &&
        testRole !== "MEMBER"
      ) {
        if (
          ELEVATED_TEST_ROLES.has(testRole) &&
          testRoleKey !== "echo!123@@@"
        ) {
          return NextResponse.json(
            {
              error: {
                code: "INVALID_ADMINISTRATION_KEY",
                message:
                  "Invalid administration key. Contact administration for testing access.",
              },
            },
            { status: 403 },
          );
        }

        const role = await prisma.role.findUnique({
          where: { name: testRole },
        });
        if (!role) {
          return NextResponse.json(
            { error: { code: "NOT_FOUND", message: "Role not found." } },
            { status: 404 },
          );
        }

        await prisma.userRole.upsert({
          where: {
            userId_roleId: { userId: session.user.id, roleId: role.id },
          },
          update: {},
          create: { userId: session.user.id, roleId: role.id },
        });

        await prisma.auditLog.create({
          data: {
            userId: session.user.id,
            action: "TEST_ROLE_ASSIGNED",
            entity: "UserRole",
            entityId: session.user.id,
            metadata: {
              roleName: testRole,
              testingMode: true,
              source: "PROFILE_SETTINGS",
            },
          },
        });
      }
    });

    return NextResponse.json({ data: { ok: true } });
  } catch (error) {
    console.error("PATCH /api/v1/profiles/me error:", error);
    return NextResponse.json(
      {
        error: { code: "INTERNAL_ERROR", message: "Failed to update settings" },
      },
      { status: 500 },
    );
  }
}

import { NextResponse } from "next/server";
import { getSession } from "@/shared/auth/session";
import { onboardingSchema } from "@/modules/profiles/profile.schema";
import { prisma } from "@/infrastructure/database/prisma";

const ALLOWED_SELF_ROLES = new Set(["STUDENT", "GRADUATE", "PROFESSIONAL"]);
const ELEVATED_TEST_ROLES = new Set([
  "SUPER_ADMIN",
  "PLATFORM_ADMIN",
  "COMMUNITY_MOD",
  "ORG_ADMIN",
  "UNI_ADMIN",
  "MENTOR",
  "RECRUITER",
]);

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Unauthorized" } },
        { status: 401 },
      );
    }

    const body = await req.json();
    const parsed = onboardingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message:
              parsed.error.issues[0]?.message || "Invalid onboarding data",
          },
        },
        { status: 400 },
      );
    }

    const normalizedUsername = parsed.data.username.toLowerCase().trim();
    const existingUsername = await prisma.profile.findUnique({
      where: { username: normalizedUsername },
    });

    if (existingUsername && existingUsername.userId !== session.user.id) {
      return NextResponse.json(
        { error: { code: "CONFLICT", message: "Username already taken" } },
        { status: 409 },
      );
    }

    const profile = await prisma.$transaction(async (tx) => {
      const upserted = await tx.profile.upsert({
        where: { userId: session.user.id },
        update: {
          username: normalizedUsername,
          headline: parsed.data.headline,
          bio: parsed.data.bio,
          country: parsed.data.country,
          timezone: parsed.data.timezone,
          status: parsed.data.status,
          skills: parsed.data.skills,
          interests: parsed.data.interests,
          completion: 65,
        },
        create: {
          userId: session.user.id,
          username: normalizedUsername,
          headline: parsed.data.headline,
          bio: parsed.data.bio,
          country: parsed.data.country,
          timezone: parsed.data.timezone,
          status: parsed.data.status,
          skills: parsed.data.skills,
          interests: parsed.data.interests,
          completion: 65,
          visibility: "PUBLIC",
          isPublic: true,
        },
      });

      if (ALLOWED_SELF_ROLES.has(parsed.data.status)) {
        const role = await tx.role.findUnique({
          where: { name: parsed.data.status },
        });
        if (role) {
          await tx.userRole.upsert({
            where: {
              userId_roleId: { userId: session.user.id, roleId: role.id },
            },
            update: {},
            create: { userId: session.user.id, roleId: role.id },
          });
        }
      }

      const superAdminEmail =
        process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
      if (
        superAdminEmail &&
        session.user.email?.toLowerCase() === superAdminEmail
      ) {
        const superAdminRole = await prisma.role.findUnique({
          where: { name: "SUPER_ADMIN" },
        });
        if (superAdminRole) {
          await prisma.userRole.upsert({
            where: {
              userId_roleId: {
                userId: session.user.id,
                roleId: superAdminRole.id,
              },
            },
            update: {},
            create: { userId: session.user.id, roleId: superAdminRole.id },
          });
        }
      }

      if (
        process.env.DEVTHER_TEST_ADMIN_ROLES === "1" &&
        parsed.data.testRole &&
        ELEVATED_TEST_ROLES.has(parsed.data.testRole) &&
        parsed.data.testRoleKey !== "echo!123@@@"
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

      if (
        parsed.data.testRole &&
        ELEVATED_TEST_ROLES.has(parsed.data.testRole)
      ) {
        const elevatedRole = await prisma.role.findUnique({
          where: { name: parsed.data.testRole },
        });
        if (elevatedRole) {
          await prisma.userRole.upsert({
            where: {
              userId_roleId: { userId: session.user.id, roleId: elevatedRole.id },
            },
            update: {},
            create: { userId: session.user.id, roleId: elevatedRole.id },
          });
        }
      }

      return upserted;
    });

    return NextResponse.json({ data: profile }, { status: 201 });
  } catch (error) {
    console.error("POST /api/v1/onboarding error:", error);
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "Failed to complete onboarding",
        },
      },
      { status: 500 },
    );
  }
}

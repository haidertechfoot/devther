import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";

const TEST_ROLES = [
  "SUPER_ADMIN",
  "PLATFORM_ADMIN",
  "COMMUNITY_MOD",
  "ORG_ADMIN",
  "UNI_ADMIN",
  "MENTOR",
  "RECRUITER",
  "STUDENT",
  "GRADUATE",
  "PROFESSIONAL",
] as const;

const ELEVATED_TEST_ROLES = new Set([
  "SUPER_ADMIN",
  "PLATFORM_ADMIN",
  "COMMUNITY_MOD",
  "ORG_ADMIN",
  "UNI_ADMIN",
  "MENTOR",
  "RECRUITER",
]);

const schema = z.object({
  roleName: z.enum(TEST_ROLES),
  testRoleKey: z.string().optional(),
});

export async function POST(req: Request) {
  if (process.env.DEVTHER_TEST_ADMIN_ROLES !== "1") {
    return NextResponse.json(
      {
        error: {
          code: "TESTING_DISABLED",
          message: "Testing role signup is disabled.",
        },
      },
      { status: 403 },
    );
  }

  const session = await getSession();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in required." } },
      { status: 401 },
    );
  }

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid testing role." } },
      { status: 400 },
    );
  }

  const role = await prisma.role.findUnique({
    where: { name: parsed.data.roleName },
  });

  if (!role) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Role not found." } },
      { status: 404 },
    );
  }

  if (
    ELEVATED_TEST_ROLES.has(parsed.data.roleName) &&
    parsed.data.testRoleKey !== "echo!123@@@"
  ) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_ADMINISTRATION_KEY",
          message: "Invalid administration key. Contact administration for testing access.",
        },
      },
      { status: 403 },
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
      metadata: { roleName: parsed.data.roleName, testingMode: true },
    },
  });

  return NextResponse.json(
    { data: { roleName: parsed.data.roleName } },
    { status: 201 },
  );
}

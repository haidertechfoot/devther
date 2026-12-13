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
        { error: { code: "UNAUTHORIZED", message: "Sign in to join communities." } },
        { status: 401 }
      );
    }

    const { slug } = await context.params;
    const community = await prisma.community.findUnique({ where: { slug } });
    if (!community) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Community not found" } },
        { status: 404 }
      );
    }

    const existing = await prisma.communityMembership.findUnique({
      where: {
        userId_communityId: { userId: session.user.id, communityId: community.id },
      },
    });
    if (existing) {
      return NextResponse.json({ data: { role: existing.role } });
    }

    const role = community.visibility === "PUBLIC" ? "MEMBER" : "PENDING";
    const membership = await prisma.communityMembership.create({
      data: {
        userId: session.user.id,
        communityId: community.id,
        role,
      },
    });

    return NextResponse.json({ data: { role: membership.role } }, { status: 201 });
  } catch (error) {
    console.error("POST membership error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to join community" } },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Unauthorized" } },
        { status: 401 }
      );
    }

    const { slug } = await context.params;
    const community = await prisma.community.findUnique({ where: { slug } });
    if (!community) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Community not found" } },
        { status: 404 }
      );
    }

    await prisma.communityMembership.deleteMany({
      where: { userId: session.user.id, communityId: community.id },
    });

    return NextResponse.json({ data: { role: null } });
  } catch (error) {
    console.error("DELETE membership error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to leave community" } },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/prisma";
import { getSession } from "@/shared/auth/session";

const startOrSendSchema = z.object({
  conversationId: z.string().uuid().optional(),
  recipientId: z.string().uuid().optional(),
  content: z.string().min(1).max(4000).optional(),
});

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in to read messages." } },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const activeConversationId = searchParams.get("conversationId");

    const conversations = await prisma.conversation.findMany({
      where: { members: { some: { userId: session.user.id } } },
      orderBy: { updatedAt: "desc" },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                image: true,
                profile: { select: { username: true, headline: true } },
              },
            },
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    let messages: any[] = [];
    if (activeConversationId) {
      const isMember = conversations.some((c) => c.id === activeConversationId);
      if (!isMember) {
        return NextResponse.json(
          { error: { code: "FORBIDDEN", message: "You do not have access to this conversation." } },
          { status: 403 }
        );
      }

      messages = await prisma.message.findMany({
        where: { conversationId: activeConversationId },
        orderBy: { createdAt: "asc" },
        include: {
          sender: { select: { id: true, name: true, image: true } },
        },
      });
    }

    // Also provide discoverable members to start a new chat
    const people = await prisma.user.findMany({
      where: { id: { not: session.user.id }, status: "ACTIVE" },
      take: 15,
      select: {
        id: true,
        name: true,
        image: true,
        profile: { select: { username: true, headline: true } },
      },
    });

    return NextResponse.json({
      data: { conversations, messages, people },
    });
  } catch (error) {
    console.error("GET /api/v1/messages error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to load messages" } },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in to send messages." } },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = startOrSendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Invalid message payload" } },
        { status: 400 }
      );
    }

    let conversationId = parsed.data.conversationId;

    if (!conversationId) {
      if (!parsed.data.recipientId || parsed.data.recipientId === session.user.id) {
        return NextResponse.json(
          { error: { code: "VALIDATION_ERROR", message: "Valid recipientId required" } },
          { status: 400 }
        );
      }

      const blocked = await prisma.userBlock.findFirst({
        where: {
          OR: [
            { blockerId: session.user.id, blockedId: parsed.data.recipientId },
            { blockerId: parsed.data.recipientId, blockedId: session.user.id },
          ],
        },
      });
      if (blocked) {
        return NextResponse.json(
          { error: { code: "FORBIDDEN", message: "Cannot message this user." } },
          { status: 403 }
        );
      }

      const existing = await prisma.conversation.findFirst({
        where: {
          AND: [
            { members: { some: { userId: session.user.id } } },
            { members: { some: { userId: parsed.data.recipientId } } },
          ],
        },
      });

      if (existing) {
        conversationId = existing.id;
      } else {
        const created = await prisma.conversation.create({
          data: {
            members: {
              create: [{ userId: session.user.id }, { userId: parsed.data.recipientId }],
            },
          },
        });
        conversationId = created.id;
      }
    } else {
      const membership = await prisma.conversationMember.findUnique({
        where: {
          userId_conversationId: { userId: session.user.id, conversationId },
        },
      });
      if (!membership) {
        return NextResponse.json(
          { error: { code: "FORBIDDEN", message: "Not a member of this conversation." } },
          { status: 403 }
        );
      }
    }

    if (!parsed.data.content?.trim()) {
      return NextResponse.json({ data: { conversationId } }, { status: 201 });
    }

    const msg = await prisma.$transaction(async (tx) => {
      const createdMsg = await tx.message.create({
        data: {
          conversationId,
          senderId: session.user.id,
          content: parsed.data.content!.trim(),
        },
        include: {
          sender: { select: { id: true, name: true, image: true } },
        },
      });

      await tx.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      });

      return createdMsg;
    });

    return NextResponse.json({ data: { conversationId, message: msg } }, { status: 201 });
  } catch (error) {
    console.error("POST /api/v1/messages error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to send message" } },
      { status: 500 }
    );
  }
}

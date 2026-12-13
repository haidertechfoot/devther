import { prisma } from "@/infrastructure/database/prisma";

export class MessagingRepository {
    async getOrCreateConversation(user1Id: string, user2Id: string) {
        const existing = await prisma.conversation.findFirst({
            where: {
                AND: [
                    { members: { some: { userId: user1Id } } },
                    { members: { some: { userId: user2Id } } }
                ]
            }
        });

        if (existing) return existing;

        return prisma.conversation.create({
            data: {
                members: {
                    create: [{ userId: user1Id }, { userId: user2Id }]
                }
            }
        });
    }

    async sendMessage(conversationId: string, senderId: string, content: string) {
        return prisma.message.create({
            data: { conversationId, senderId, content }
        });
    }

    async getMessages(conversationId: string, limit = 50) {
        return prisma.message.findMany({
            where: { conversationId },
            orderBy: { createdAt: "desc" },
            take: limit
        });
    }
}

export class NotificationRepository {
    async create(userId: string, type: string, title: string, content: string, link?: string) {
        return prisma.notification.create({
            data: { userId, type, title, content, link }
        });
    }

    async getUnread(userId: string) {
        return prisma.notification.findMany({
            where: { userId, isRead: false },
            orderBy: { createdAt: "desc" }
        });
    }

    async markAsRead(notificationId: string) {
        return prisma.notification.update({
            where: { id: notificationId },
            data: { isRead: true }
        });
    }
}

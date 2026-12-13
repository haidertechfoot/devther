import { prisma } from "@/infrastructure/database/prisma";

export class CommunityRepository {
    async create(data: { name: string; slug: string; description?: string; category: string; visibility: string }) {
        return prisma.community.create({
            data,
        });
    }

    async findBySlug(slug: string) {
        return prisma.community.findUnique({
            where: { slug },
            include: {
                _count: {
                    select: { members: true }
                }
            }
        });
    }

    async join(userId: string, communityId: string) {
        return prisma.communityMembership.create({
            data: {
                userId,
                communityId,
                role: "MEMBER"
            }
        });
    }

    async leave(userId: string, communityId: string) {
        return prisma.communityMembership.delete({
            where: {
                userId_communityId: { userId, communityId }
            }
        });
    }
}

export class PostRepository {
    async create(data: { authorId: string; communityId?: string; title: string; content: string; type?: string; tags?: string[] }) {
        return prisma.post.create({
            data: {
                ...data,
                type: data.type || "DISCUSSION"
            }
        });
    }

    async getFeed(page = 1, limit = 20) {
        return prisma.post.findMany({
            skip: (page - 1) * limit,
            take: limit,
            orderBy: { createdAt: "desc" },
            include: {
                author: {
                    select: { name: true, image: true, profile: { select: { username: true } } }
                },
                community: {
                    select: { name: true, slug: true }
                },
                _count: {
                    select: { comments: true, votes: true }
                }
            }
        });
    }

    async addVote(userId: string, postId: string, value: number) {
        return prisma.postVote.upsert({
            where: {
                userId_postId: { userId, postId }
            },
            update: { value },
            create: { userId, postId, value }
        });
    }
}

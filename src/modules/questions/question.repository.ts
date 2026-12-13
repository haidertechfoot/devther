import { prisma } from "@/infrastructure/database/prisma";

export class QuestionRepository {
    async create(data: { authorId: string; title: string; content: string; tags: string[]; communityId?: string }) {
        return prisma.$transaction(async (tx) => {
            const post = await tx.post.create({
                data: {
                    authorId: data.authorId,
                    title: data.title,
                    content: data.content,
                    type: "QUESTION",
                    tags: data.tags,
                    communityId: data.communityId
                }
            });

            return tx.question.create({
                data: {
                    postId: post.id,
                    authorId: data.authorId
                },
                include: { post: true }
            });
        });
    }

    async addAnswer(questionId: string, authorId: string, content: string) {
        return prisma.answer.create({
            data: {
                questionId,
                authorId,
                content
            }
        });
    }

    async acceptAnswer(questionId: string, answerId: string, userId: string) {
        return prisma.$transaction(async (tx) => {
            const question = await tx.question.findUnique({
                where: { id: questionId }
            });

            if (!question || question.authorId !== userId) {
                throw new Error("Unauthorized to accept answer for this question");
            }

            // Unset previous accepted answer if any
            await tx.answer.updateMany({
                where: { questionId, isAccepted: true },
                data: { isAccepted: false }
            });

            // Set new accepted answer
            await tx.answer.update({
                where: { id: answerId },
                data: { isAccepted: true }
            });

            return tx.question.update({
                where: { id: questionId },
                data: { acceptedAnswerId: answerId }
            });
        });
    }

    async search(query: string) {
        return prisma.post.findMany({
            where: {
                type: "QUESTION",
                OR: [
                    { title: { contains: query, mode: "insensitive" } },
                    { content: { contains: query, mode: "insensitive" } },
                    { tags: { has: query } }
                ]
            },
            include: {
                author: { select: { name: true } },
                question: {
                    include: {
                        _count: { select: { answers: true } }
                    }
                }
            }
        });
    }
}

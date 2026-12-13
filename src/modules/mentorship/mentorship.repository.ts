import { prisma } from "@/infrastructure/database/prisma";

export class MentorshipRepository {
    async createMentorProfile(userId: string, data: { expertise: string[]; bio: string; languages: string[]; topics: string[] }) {
        return prisma.mentorProfile.create({
            data: { userId, ...data }
        });
    }

    async findMentors(expertise?: string) {
        return prisma.mentorProfile.findMany({
            where: {
                expertise: expertise ? { has: expertise } : undefined
            },
            include: {
                user: { select: { name: true, image: true } }
            }
        });
    }

    async requestMentorship(requesterId: string, mentorId: string, topic: string, message?: string) {
        return prisma.mentorRequest.create({
            data: { requesterId, mentorId, topic, message }
        });
    }
}

export class LearningRepository {
    async createPath(data: { title: string; slug: string; description: string; category: string; modules: any }) {
        return prisma.learningPath.create({
            data
        });
    }

    async enroll(userId: string, pathId: string) {
        return prisma.learningEnrollment.create({
            data: { userId, pathId }
        });
    }

    async updateProgress(userId: string, pathId: string, progress: number) {
        return prisma.learningEnrollment.update({
            where: { userId_pathId: { userId, pathId } },
            data: { 
                progress,
                status: progress >= 100 ? "COMPLETED" : "ENROLLED"
            }
        });
    }
}

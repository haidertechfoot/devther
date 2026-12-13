import { prisma } from "@/infrastructure/database/prisma";

export class CareerRepository {
    async createJob(data: { organizationId: string; title: string; slug: string; description: string; type: string; location: string; isRemote: boolean; skills: string[] }) {
        return prisma.job.create({
            data
        });
    }

    async getJobs(filters: { type?: string; location?: string; isRemote?: boolean; query?: string }) {
        return prisma.job.findMany({
            where: {
                status: "PUBLISHED",
                type: filters.type,
                location: filters.location,
                isRemote: filters.isRemote,
                OR: filters.query ? [
                    { title: { contains: filters.query, mode: "insensitive" } },
                    { description: { contains: filters.query, mode: "insensitive" } }
                ] : undefined
            },
            include: {
                organization: { select: { name: true, logo: true } }
            },
            orderBy: { createdAt: "desc" }
        });
    }

    async apply(userId: string, jobId: string, cvUrl?: string) {
        return prisma.application.create({
            data: { userId, jobId, cvUrl }
        });
    }

    async updateApplicationStatus(applicationId: string, status: string) {
        return prisma.application.update({
            where: { id: applicationId },
            data: { status }
        });
    }
}

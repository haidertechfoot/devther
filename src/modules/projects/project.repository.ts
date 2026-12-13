import { prisma } from "@/infrastructure/database/prisma";

export class ProjectRepository {
    async create(data: { title: string; slug: string; description: string; goals?: string; stack: string[]; roles: string[] }) {
        return prisma.project.create({
            data
        });
    }

    async addMember(projectId: string, userId: string, role: string) {
        return prisma.projectMember.create({
            data: { projectId, userId, role }
        });
    }
}

export class EventRepository {
    async create(data: { title: string; slug: string; description: string; category: string; startTime: Date; endTime: Date; location?: string; isOnline: boolean; capacity?: number }) {
        return prisma.event.create({
            data
        });
    }

    async register(eventId: string, userId: string) {
        return prisma.eventRegistration.create({
            data: { eventId, userId }
        });
    }
}

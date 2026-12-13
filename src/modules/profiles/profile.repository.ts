import { prisma } from "@/infrastructure/database/prisma";
import { Profile } from "@prisma/client";

export class ProfileRepository {
    async findByUserId(userId: string) {
        return prisma.profile.findUnique({
            where: { userId },
        });
    }

    async findByUsername(username: string) {
        return prisma.profile.findUnique({
            where: { username },
            include: { user: true },
        });
    }

    async create(data: Partial<Profile> & { userId: string; username: string }) {
        return prisma.profile.create({
            data: data as any,
        });
    }

    async update(userId: string, data: any) {
        return prisma.profile.update({
            where: { userId },
            data,
        });
    }
}

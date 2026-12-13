import { prisma } from "@/infrastructure/database/prisma";

export class UniversityRepository {
    async findAll() {
        return prisma.university.findMany({
            include: { departments: true },
        });
    }

    async findById(id: string) {
        return prisma.university.findUnique({
            where: { id },
            include: { departments: true },
        });
    }

    async create(data: { name: string; domain?: string; country: string; logo?: string }) {
        return prisma.university.create({
            data,
        });
    }

    async addDepartment(universityId: string, name: string) {
        return prisma.department.create({
            data: { universityId, name },
        });
    }

    async addMembership(userId: string, universityId: string, role: string) {
        return prisma.universityMembership.create({
            data: {
                userId,
                universityId,
                role,
                status: "PENDING",
            },
        });
    }

    async getMemberships(userId: string) {
        return prisma.universityMembership.findMany({
            where: { userId },
            include: { university: true },
        });
    }
}

export class OrganizationRepository {
    async findBySlug(slug: string) {
        return prisma.organization.findUnique({
            where: { slug },
        });
    }

    async create(data: { name: string; slug: string; logo?: string; website?: string; bio?: string }) {
        return prisma.organization.create({
            data,
        });
    }

    async addMembership(userId: string, organizationId: string, role: string) {
        return prisma.organizationMembership.create({
            data: {
                userId,
                organizationId,
                role,
            },
        });
    }

    async getMemberships(userId: string) {
        return prisma.organizationMembership.findMany({
            where: { userId },
            include: { organization: true },
        });
    }
}

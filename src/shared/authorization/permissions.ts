import { prisma } from "@/infrastructure/database/prisma";

export async function hasPermission(userId: string, permission: string): Promise<boolean> {
    const userWithRoles = await prisma.user.findUnique({
        where: { id: userId },
        include: {
            roles: {
                include: {
                    role: {
                        include: {
                            permissions: {
                                include: {
                                    permission: true
                                }
                            }
                        }
                    }
                }
            }
        }
    });

    if (!userWithRoles) return false;

    // Super Admin check
    const isSuperAdmin = userWithRoles.roles.some(ur => ur.role.name === "SUPER_ADMIN");
    if (isSuperAdmin) return true;

    return userWithRoles.roles.some(ur => 
        ur.role.permissions.some(rp => rp.permission.action === permission)
    );
}

export async function requirePermission(userId: string, permission: string) {
    const allowed = await hasPermission(userId, permission);
    if (!allowed) {
        throw new Error("Forbidden: Missing permission " + permission);
    }
}

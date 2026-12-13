import { prisma } from "@/infrastructure/database/prisma";

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { username } = body;

        const profile = await prisma.profile.findUnique({
            where: { username },
        });

        return Response.json({ available: !profile });
    } catch (error) {
        return Response.json({ error: "Failed to check username" }, { status: 500 });
    }
}

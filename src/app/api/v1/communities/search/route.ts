import { prisma } from "@/infrastructure/database/prisma";

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q");

    if (!query) return Response.json([]);

    const communities = await prisma.community.findMany({
        where: {
            OR: [
                { name: { contains: query, mode: "insensitive" } },
                { description: { contains: query, mode: "insensitive" } },
                { category: { contains: query, mode: "insensitive" } },
            ],
        },
        take: 10,
    });

    return Response.json(communities);
}

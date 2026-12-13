import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/database/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = (searchParams.get("q") || "").trim();
  const type = searchParams.get("type") || "all";

  if (!query) {
    return NextResponse.json({ posts: [], users: [], communities: [], jobs: [] });
  }

  const results: Record<string, unknown> = {};

  if (type === "all" || type === "posts") {
    results.posts = await prisma.post.findMany({
      where: {
        OR: [
          { title: { contains: query, mode: "insensitive" } },
          { content: { contains: query, mode: "insensitive" } },
        ],
      },
      take: 5,
      include: {
        author: { select: { name: true } },
        question: { select: { id: true } },
      },
    });
  }

  if (type === "all" || type === "users") {
    results.users = await prisma.profile.findMany({
      where: {
        isPublic: true,
        OR: [
          { username: { contains: query, mode: "insensitive" } },
          { headline: { contains: query, mode: "insensitive" } },
          { user: { name: { contains: query, mode: "insensitive" } } },
        ],
      },
      take: 5,
      include: { user: { select: { name: true, image: true } } },
    });
  }

  if (type === "all" || type === "communities") {
    results.communities = await prisma.community.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { description: { contains: query, mode: "insensitive" } },
          { category: { contains: query, mode: "insensitive" } },
        ],
      },
      take: 5,
    });
  }

  if (type === "all" || type === "jobs") {
    results.jobs = await prisma.job.findMany({
      where: {
        status: "PUBLISHED",
        OR: [
          { title: { contains: query, mode: "insensitive" } },
          { location: { contains: query, mode: "insensitive" } },
          { organization: { name: { contains: query, mode: "insensitive" } } },
        ],
      },
      take: 5,
      include: { organization: { select: { name: true } } },
    });
  }

  return NextResponse.json(results);
}

import { prisma } from "./prisma";

async function main() {
  const seedEmails = [
    "haider@devther.dev",
    "maya@devther.dev",
    "daniel@devther.dev",
    "elena@devther.dev",
  ];

  const seedCommunitySlugs = [
    "internship",
    "nextjs-typescript",
    "backend-postgres",
    "ai-engineering",
    "campus-builders",
    "security-guild",
  ];

  const seedJobSlugs = [
    "software-engineering-intern-cloudscale",
    "junior-fullstack-engineer-vercel-labs",
    "graduate-product-engineer-linear-craft",
    "ai-eval-engineer-openpulse",
  ];

  const seedLearningSlugs = [
    "backend-engineering-from-campus-to-prod",
    "fullstack-nextjs-typescript",
    "ai-systems-and-agent-engineering",
  ];

  const seedProjectSlugs = [
    "devther-open-cli",
    "campus-study-sync",
    "pg-index-advisor",
  ];

  const seedEventSlugs = [
    "global-campus-to-industry-hackathon",
    "system-design-live-teardown",
    "berlin-early-career-builders-meetup",
  ];

  const posts = await prisma.post.deleteMany({
    where: {
      OR: [
        { author: { email: { in: seedEmails } } },
        { community: { slug: { in: seedCommunitySlugs } } },
      ],
    },
  });

  const events = await prisma.event.deleteMany({
    where: { slug: { in: seedEventSlugs } },
  });

  const projects = await prisma.project.deleteMany({
    where: { slug: { in: seedProjectSlugs } },
  });

  const learningPaths = await prisma.learningPath.deleteMany({
    where: { slug: { in: seedLearningSlugs } },
  });

  const jobs = await prisma.job.deleteMany({
    where: { slug: { in: seedJobSlugs } },
  });

  const communities = await prisma.community.deleteMany({
    where: { slug: { in: seedCommunitySlugs } },
  });

  const organizations = await prisma.organization.deleteMany({
    where: {
      slug: {
        in: ["cloudscale", "vercel-labs", "linear-craft", "openpulse-ai"],
      },
    },
  });

  const universities = await prisma.university.deleteMany({
    where: {
      name: {
        in: [
          "MIT Computer Science & AI",
          "ETH Zurich Informatics",
          "NUST School of Electrical & CS",
          "University of Lagos Engineering",
        ],
      },
    },
  });

  const users = await prisma.user.deleteMany({
    where: { email: { in: seedEmails } },
  });

  const result = {
    posts,
    events,
    projects,
    learningPaths,
    jobs,
    communities,
    organizations,
    universities,
    users,
  };

  console.log("Demo seed cleanup completed.");
  console.log(
    JSON.stringify(
      {
        postsDeleted: result.posts.count,
        eventsDeleted: result.events.count,
        projectsDeleted: result.projects.count,
        learningPathsDeleted: result.learningPaths.count,
        jobsDeleted: result.jobs.count,
        communitiesDeleted: result.communities.count,
        organizationsDeleted: result.organizations.count,
        universitiesDeleted: result.universities.count,
        usersDeleted: result.users.count,
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    console.error("Seed cleanup failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

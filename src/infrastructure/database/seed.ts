import { prisma } from "./prisma";

async function main() {
  if (process.env.DEVTHER_RUN_DEMO_SEED !== "1") {
    throw new Error(
      "Demo seeding is disabled. Use npm run db:seed:clean to remove demo fixtures.",
    );
  }

  console.log("Seeding DEVTHER platform data...");

  // 1. Seed Roles & Permissions (Blueprint Section 9)
  const roles = [
    { name: "STUDENT", description: "Current university student" },
    { name: "GRADUATE", description: "Recent graduate / early-career" },
    {
      name: "PROFESSIONAL",
      description: "Industry software engineer / professional",
    },
    { name: "MENTOR", description: "Approved technical mentor" },
    { name: "EDUCATOR", description: "University educator / faculty" },
    { name: "RECRUITER", description: "Scoped organization recruiter" },
    { name: "ORG_ADMIN", description: "Organization administrator" },
    { name: "COMMUNITY_MOD", description: "Community moderator" },
    { name: "UNI_ADMIN", description: "University administrator" },
    { name: "PLATFORM_ADMIN", description: "Platform administrator" },
    {
      name: "SUPER_ADMIN",
      description: "Super administrator with all permissions",
    },
  ];

  for (const role of roles) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: { description: role.description },
      create: role,
    });
  }

  const permissions = [
    { action: "users.read.public", description: "Read public profiles" },
    { action: "users.update.self", description: "Update own profile" },
    { action: "users.suspend", description: "Suspend or reactivate users" },
    { action: "posts.create", description: "Create discussions and showcases" },
    { action: "posts.update.own", description: "Edit own posts" },
    { action: "posts.delete.own", description: "Delete own posts" },
    {
      action: "posts.moderate.scoped",
      description: "Moderate scoped community posts",
    },
    { action: "communities.create", description: "Create communities" },
    {
      action: "communities.manage.scoped",
      description: "Manage community settings & members",
    },
    {
      action: "jobs.create.organization",
      description: "Draft organization jobs",
    },
    {
      action: "jobs.publish.organization",
      description: "Publish organization jobs",
    },
    {
      action: "applications.read.organization",
      description: "Review org applications",
    },
    { action: "mentorship.offer", description: "Offer mentorship" },
    { action: "mentorship.request", description: "Request mentorship" },
    { action: "admin.dashboard.read", description: "Access admin dashboard" },
    {
      action: "admin.reports.resolve",
      description: "Resolve moderation reports",
    },
    { action: "admin.audit.read", description: "Read append-only audit logs" },
  ];

  for (const perm of permissions) {
    await prisma.permission.upsert({
      where: { action: perm.action },
      update: { description: perm.description },
      create: perm,
    });
  }

  // 2. Seed Founding Users & Profiles
  const seedUsers = [
    {
      email: "haider@devther.dev",
      name: "Haider Rasheed",
      username: "haider",
      headline: "Founder & Systems Architect · Building DEVTHER",
      bio: "Bridging campus engineers and industry builders. Shipping full-stack TypeScript, PostgreSQL, and distributed systems.",
      country: "Pakistan",
      timezone: "Asia/Karachi",
      status: "PROFESSIONAL",
      skills: [
        "TypeScript",
        "Next.js",
        "PostgreSQL",
        "Prisma",
        "System Design",
      ],
      interests: ["Developer Tools", "Open Source", "EdTech"],
      goals: [
        "Connect students with real engineering mentors",
        "Scale open communities",
      ],
      github: "https://github.com/devther",
      roleNames: ["PROFESSIONAL", "MENTOR", "PLATFORM_ADMIN"],
    },
    {
      email: "maya@devther.dev",
      name: "Maya Lin",
      username: "mayalin",
      headline:
        "Senior Staff Engineer @ CloudScale · Distributed Systems Mentor",
      bio: "10+ years building low-latency data pipelines and mentoring university grads transitioning into backend engineering.",
      country: "Singapore",
      timezone: "Asia/Singapore",
      status: "MENTOR",
      skills: ["Go", "Rust", "PostgreSQL", "Kafka", "Kubernetes"],
      interests: ["Distributed Systems", "Mentorship", "Architecture"],
      goals: ["Mentor 20+ students this year"],
      github: "https://github.com/mayalin",
      roleNames: ["PROFESSIONAL", "MENTOR"],
    },
    {
      email: "daniel@devther.dev",
      name: "Daniel Okonkwo",
      username: "daniel_cs",
      headline: "Final Year CS Student · Full-Stack & AI Tooling Builder",
      bio: "Building open-source campus tools and preparing for backend engineering internships.",
      country: "Nigeria",
      timezone: "Africa/Lagos",
      status: "STUDENT",
      skills: ["React", "TypeScript", "Python", "FastAPI", "Docker"],
      interests: ["AI Agents", "Web Performance", "Hackathons"],
      goals: [
        "Land summer software engineering internship",
        "Ship 3 open-source tools",
      ],
      github: "https://github.com/daniel-okonkwo",
      roleNames: ["STUDENT"],
    },
    {
      email: "elena@devther.dev",
      name: "Elena Rostova",
      username: "elena_talent",
      headline: "Technical Talent Lead @ Vercel Labs",
      bio: "Helping early-career builders and graduates find high-ownership engineering roles.",
      country: "Germany",
      timezone: "Europe/Berlin",
      status: "RECRUITER",
      skills: ["Technical Recruiting", "Early Careers", "Engineering Culture"],
      interests: ["University Partnerships", "Developer Experience"],
      goals: ["Hire passionate junior & intern builders"],
      roleNames: ["RECRUITER", "ORG_ADMIN"],
    },
  ];

  const usersByUsername: Record<string, string> = {};

  for (const u of seedUsers) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, emailVerified: true },
      create: {
        email: u.email,
        name: u.name,
        emailVerified: true,
      },
    });

    await prisma.profile.upsert({
      where: { userId: user.id },
      update: {
        headline: u.headline,
        bio: u.bio,
        country: u.country,
        timezone: u.timezone,
        status: u.status,
        skills: u.skills,
        interests: u.interests,
        goals: u.goals,
        github: u.github,
        completion: 85,
        visibility: "PUBLIC",
        isPublic: true,
      },
      create: {
        userId: user.id,
        username: u.username,
        headline: u.headline,
        bio: u.bio,
        country: u.country,
        timezone: u.timezone,
        status: u.status,
        skills: u.skills,
        interests: u.interests,
        goals: u.goals,
        github: u.github,
        completion: 85,
        visibility: "PUBLIC",
        isPublic: true,
      },
    });

    for (const rName of u.roleNames) {
      const role = await prisma.role.findUnique({ where: { name: rName } });
      if (role) {
        await prisma.userRole.upsert({
          where: { userId_roleId: { userId: user.id, roleId: role.id } },
          update: {},
          create: { userId: user.id, roleId: role.id },
        });
      }
    }

    usersByUsername[u.username] = user.id;
  }

  // 3. Seed Universities & Organizations
  const universities = [
    {
      name: "MIT Computer Science & AI",
      domain: "mit.edu",
      country: "United States",
      verified: true,
    },
    {
      name: "ETH Zurich Informatics",
      domain: "ethz.ch",
      country: "Switzerland",
      verified: true,
    },
    {
      name: "NUST School of Electrical & CS",
      domain: "nust.edu.pk",
      country: "Pakistan",
      verified: true,
    },
    {
      name: "University of Lagos Engineering",
      domain: "unilag.edu.ng",
      country: "Nigeria",
      verified: true,
    },
  ];

  for (const uni of universities) {
    await prisma.university.upsert({
      where: { name: uni.name },
      update: { verified: uni.verified },
      create: uni,
    });
  }

  const orgData = [
    {
      name: "CloudScale Systems",
      slug: "cloudscale",
      website: "https://cloudscale.dev",
      bio: "High-throughput serverless PostgreSQL & distributed compute infrastructure.",
      verified: true,
    },
    {
      name: "Vercel Labs",
      slug: "vercel-labs",
      website: "https://vercel.com",
      bio: "Frontend cloud and developer workflow tooling for modern engineering teams.",
      verified: true,
    },
    {
      name: "Linear Craft",
      slug: "linear-craft",
      website: "https://linear.app",
      bio: "Purpose-built software project planning and product engineering workspace.",
      verified: true,
    },
    {
      name: "OpenPulse AI",
      slug: "openpulse-ai",
      website: "https://openpulse.ai",
      bio: "Applied AI evaluation and observability tooling for production builders.",
      verified: false,
    },
  ];

  const orgsBySlug: Record<string, string> = {};
  for (const o of orgData) {
    const org = await prisma.organization.upsert({
      where: { slug: o.slug },
      update: { verified: o.verified, bio: o.bio },
      create: o,
    });
    orgsBySlug[o.slug] = org.id;
  }

  if (usersByUsername.elena_talent && orgsBySlug["vercel-labs"]) {
    await prisma.organizationMembership.upsert({
      where: {
        userId_organizationId: {
          userId: usersByUsername.elena_talent,
          organizationId: orgsBySlug["vercel-labs"],
        },
      },
      update: {},
      create: {
        userId: usersByUsername.elena_talent,
        organizationId: orgsBySlug["vercel-labs"],
        role: "ADMIN",
      },
    });
  }

  // 4. Seed Communities
  const communitiesData = [
    {
      name: "Verified Internship Track",
      slug: "internship",
      category: "Career",
      visibility: "PUBLIC",
      description:
        "For students preparing for verified software engineering internships. Share resume reviews, interview prep, and build logs.",
      rules: [
        "Be constructive with resume feedback",
        "No spam or affiliate links",
        "Share real interview learnings",
      ],
    },
    {
      name: "Next.js & TypeScript",
      slug: "nextjs-typescript",
      category: "Development",
      visibility: "PUBLIC",
      description:
        "App Router architecture, React Server Components, type-safe APIs, and production deployment patterns.",
      rules: [
        "Include reproducible code snippets",
        "Mark solved threads clearly",
      ],
    },
    {
      name: "Backend & Postgres",
      slug: "backend-postgres",
      category: "Infrastructure",
      visibility: "PUBLIC",
      description:
        "Database schema modeling, indexing, Prisma migrations, transactions, queues, and scaling modular monoliths.",
      rules: [
        "Post EXPLAIN ANALYZE when asking about slow queries",
        "Keep discussions practical",
      ],
    },
    {
      name: "AI Engineering & Agents",
      slug: "ai-engineering",
      category: "AI/ML",
      visibility: "PUBLIC",
      description:
        "Building reliable LLM products, tool-calling agents, eval pipelines, and shipping real AI software without gatekeeping.",
      rules: ["Share benchmarks and real trade-offs", "Respect attribution"],
    },
    {
      name: "Campus Builders Global",
      slug: "campus-builders",
      category: "Academic",
      visibility: "RESTRICTED",
      description:
        "University students shipping real projects outside class. Find hackathon teammates, faculty mentors, and peer feedback.",
      rules: ["Verify your student or educator status", "Support beginners"],
    },
    {
      name: "Security & AppSec Guild",
      slug: "security-guild",
      category: "Security",
      visibility: "PRIVATE",
      description:
        "Authorization design, RBAC/BOLA audits, OWASP hardening, and responsible disclosure discussions.",
      rules: ["No live exploit targets", "Educate and defend"],
    },
  ];

  const communitiesBySlug: Record<string, string> = {};
  for (const c of communitiesData) {
    const comm = await prisma.community.upsert({
      where: { slug: c.slug },
      update: {
        description: c.description,
        category: c.category,
        visibility: c.visibility,
        rules: c.rules,
      },
      create: c,
    });
    communitiesBySlug[c.slug] = comm.id;

    // Add founder memberships
    for (const uname of ["haider", "daniel_cs", "maya"]) {
      const uid = usersByUsername[uname === "maya" ? "mayalin" : uname];
      if (uid) {
        await prisma.communityMembership.upsert({
          where: { userId_communityId: { userId: uid, communityId: comm.id } },
          update: {},
          create: {
            userId: uid,
            communityId: comm.id,
            role: uname === "haider" ? "OWNER" : "MEMBER",
          },
        });
      }
    }
  }

  // 5. Seed Posts & Questions (only if empty so user edits aren't duplicated)
  const existingPosts = await prisma.post.count();
  if (existingPosts === 0) {
    const post1 = await prisma.post.create({
      data: {
        authorId: usersByUsername.haider,
        communityId: communitiesBySlug["nextjs-typescript"],
        type: "SHOWCASE",
        title: "Why we chose a Modular Monolith over microservices for DEVTHER",
        content:
          "Starting a global platform solo or with a lean team means optimizing for velocity without sacrificing domain boundaries. Each module (identity, communities, careers, mentorship, messaging) owns its validation, policies, and repositories while sharing one PostgreSQL transactional boundary.",
        tags: ["Architecture", "NextJS", "PostgreSQL"],
        isPinned: true,
      },
    });

    const post2 = await prisma.post.create({
      data: {
        authorId: usersByUsername.daniel_cs,
        communityId: communitiesBySlug["internship"],
        type: "DISCUSSION",
        title:
          "Shipped my first full-stack campus project tracker before finals",
        content:
          "Took 3 weekends using Next.js App Router, Prisma, and Neon Postgres. Biggest lesson: design your authorization rules and database unique constraints on day one rather than bolting them on later.",
        tags: ["CampusToIndustry", "BuildInPublic", "Prisma"],
      },
    });

    await prisma.comment.create({
      data: {
        postId: post2.id,
        authorId: usersByUsername.mayalin,
        content:
          "Clean execution! Adding unique constraints at the DB layer prevents so many race conditions in production.",
      },
    });

    const qPost1 = await prisma.post.create({
      data: {
        authorId: usersByUsername.daniel_cs,
        communityId: communitiesBySlug["backend-postgres"],
        type: "QUESTION",
        title:
          "How to prevent event overbooking under concurrent registrations in PostgreSQL?",
        content:
          "When 50 students click Register at the exact same millisecond for a workshop capped at 30 seats, a naive SELECT count(*) followed by INSERT lets extra rows slip through. What is the cleanest Prisma transaction pattern?",
        codeSnippet: `await prisma.$transaction(async (tx) => {\n  const count = await tx.eventRegistration.count({ where: { eventId } });\n  if (count >= event.capacity) throw new Error("Full");\n});`,
        tags: ["PostgreSQL", "Prisma", "Concurrency"],
      },
    });

    const q1 = await prisma.question.create({
      data: {
        postId: qPost1.id,
        authorId: usersByUsername.daniel_cs,
        expectedBehavior: "Never exceed capacity even under parallel requests.",
        actualBehavior:
          "Concurrent requests both read count = 29 and insert row 30 & 31.",
      },
    });

    const ans1 = await prisma.answer.create({
      data: {
        questionId: q1.id,
        authorId: usersByUsername.mayalin,
        isAccepted: true,
        content:
          'Lock the parent Event row inside your interactive transaction using `SELECT id, capacity FROM "Event" WHERE id = $1 FOR UPDATE` via `$queryRaw`, then count existing `REGISTERED` rows and upsert. Because the parent row lock serializes writers for that specific event, capacity can never be exceeded.',
      },
    });

    await prisma.question.update({
      where: { id: q1.id },
      data: { acceptedAnswerId: ans1.id },
    });

    const qPost2 = await prisma.post.create({
      data: {
        authorId: usersByUsername.haider,
        communityId: communitiesBySlug["nextjs-typescript"],
        type: "QUESTION",
        title:
          "Best pattern for handling Next.js 16 Cache Components with dynamic auth sessions?",
        content:
          "With `cacheComponents: true` enabled in Next.js 16, what is the cleanest way to stream user-specific session UI without blocking static shell prerendering?",
        tags: ["NextJS16", "React19", "Auth"],
      },
    });

    await prisma.question.create({
      data: {
        postId: qPost2.id,
        authorId: usersByUsername.haider,
      },
    });

    await prisma.postVote.create({
      data: { userId: usersByUsername.mayalin, postId: post1.id, value: 1 },
    });
  }

  // 6. Seed Jobs / Opportunities
  const jobsData = [
    {
      slug: "software-engineering-intern-cloudscale",
      organizationId: orgsBySlug.cloudscale,
      title: "Software Engineering Intern (Database & Platform)",
      type: "INTERNSHIP",
      seniority: "INTERN",
      workMode: "REMOTE",
      location: "Remote · Global",
      salaryRange: "$4,500 – $6,000 / mo",
      isRemote: true,
      skills: ["TypeScript", "PostgreSQL", "Node.js", "SQL"],
      description:
        "Join CloudScale's Developer Experience team to build database inspection tooling, migration diagnostics, and CLI integrations used by thousands of engineers.",
      responsibilities: [
        "Ship user-facing dashboard features in Next.js and TypeScript",
        "Write integration tests against ephemeral Postgres branches",
        "Collaborate directly with staff engineers in weekly design reviews",
      ],
      requirements: [
        "Currently enrolled in CS/Engineering or self-taught with shipped projects",
        "Familiarity with relational databases and REST APIs",
      ],
    },
    {
      slug: "junior-fullstack-engineer-vercel-labs",
      organizationId: orgsBySlug["vercel-labs"],
      title: "Junior Full-Stack Product Engineer",
      type: "FULL_TIME",
      seniority: "JUNIOR",
      workMode: "HYBRID",
      location: "Berlin / Remote Europe",
      salaryRange: "€65k – €85k",
      isRemote: true,
      skills: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
      description:
        "Help build developer workflows, preview environments, and collaborative review tools for modern web teams.",
      responsibilities: [
        "Own end-to-end features from RFC to production rollout",
        "Optimize Core Web Vitals and streaming SSR behavior",
      ],
      requirements: [
        "1+ year building production React/TypeScript applications",
        "Strong eye for UI craft, accessibility, and responsive design",
      ],
    },
    {
      slug: "graduate-product-engineer-linear-craft",
      organizationId: orgsBySlug["linear-craft"],
      title: "Graduate Product Engineer",
      type: "GRADUATE",
      seniority: "JUNIOR",
      workMode: "REMOTE",
      location: "Remote (UTC-5 to UTC+3)",
      salaryRange: "$110k – $140k",
      isRemote: true,
      skills: ["TypeScript", "React", "GraphQL", "Sync Engines"],
      description:
        "Designed specifically for recent graduates who obsess over speed, keyboard-first UX, and resilient state synchronization.",
      responsibilities: [
        "Build snappy local-first product interactions",
        "Partner with product designers to polish micro-interactions",
      ],
      requirements: [
        "Recent graduate (0–2 years) with strong portfolio of shipped apps",
      ],
    },
    {
      slug: "ai-eval-engineer-openpulse",
      organizationId: orgsBySlug["openpulse-ai"],
      title: "Applied AI Evaluation Engineer",
      type: "FULL_TIME",
      seniority: "MID",
      workMode: "REMOTE",
      location: "Remote · Worldwide",
      salaryRange: "$130k – $165k",
      isRemote: true,
      skills: ["Python", "TypeScript", "LLMs", "PostgreSQL"],
      description:
        "Build automated benchmark harnesses and hallucination detection workflows for production AI applications.",
      responsibilities: [
        "Design reproducible eval suites for tool-using agents",
        "Collaborate with community researchers on open datasets",
      ],
      requirements: ["Experience shipping LLM-backed APIs in production"],
    },
  ];

  for (const job of jobsData) {
    await prisma.job.upsert({
      where: { slug: job.slug },
      update: { title: job.title, salaryRange: job.salaryRange },
      create: job,
    });
  }

  // 7. Seed Mentors
  const mentorsData = [
    {
      userId: usersByUsername.mayalin,
      title: "Senior Staff Engineer",
      company: "CloudScale Systems",
      expertise: ["Distributed Systems", "PostgreSQL", "Go", "Career Growth"],
      bio: "Happy to review backend architecture, help with first internship prep, and walk through real system design problems.",
      sessionFormat: "1:1 Video · 30 min",
      languages: ["English", "Mandarin"],
      topics: [
        "Resume & Portfolio Review",
        "System Design",
        "Backend Internships",
      ],
      rating: 4.9,
    },
    {
      userId: usersByUsername.haider,
      title: "Founder & Principal Architect",
      company: "DEVTHER",
      expertise: ["Next.js", "TypeScript", "Product Architecture", "Solo SaaS"],
      bio: "Mentoring students and early-career builders on turning side projects into production-grade SaaS platforms.",
      sessionFormat: "1:1 Video · 30 min",
      languages: ["English", "Urdu"],
      topics: ["Project Architecture", "Full-Stack Roadmaps", "Shipping MVPs"],
      rating: 5.0,
    },
  ];

  for (const m of mentorsData) {
    await prisma.mentorProfile.upsert({
      where: { userId: m.userId },
      update: { title: m.title, company: m.company, expertise: m.expertise },
      create: m,
    });
  }

  // 8. Seed Learning Paths
  const pathsData = [
    {
      slug: "backend-engineering-from-campus-to-prod",
      title: "Backend Engineering: Campus to Production",
      description:
        "Master HTTP APIs, PostgreSQL schema design, indexing, transactions, caching, and deployment discipline.",
      category: "Backend",
      difficulty: "Intermediate",
      hours: 36,
      modules: [
        {
          id: "be-1",
          title: "Relational Modeling & Normalization",
          duration: "4h",
          summary: "Design UUID schemas, foreign keys, and unique invariants.",
        },
        {
          id: "be-2",
          title: "SQL Indexing & Query Plans",
          duration: "6h",
          summary: "Read EXPLAIN ANALYZE and eliminate N+1 queries.",
        },
        {
          id: "be-3",
          title: "Authentication, RBAC & Object-Level Auth",
          duration: "8h",
          summary: "Prevent BOLA/IDOR and enforce server-side scoping.",
        },
        {
          id: "be-4",
          title: "Queues, Idempotency & Background Workers",
          duration: "8h",
          summary: "Handle retries safely with transactional outbox patterns.",
        },
        {
          id: "be-5",
          title: "Observability, Rate Limits & Launch",
          duration: "10h",
          summary: "Structured logging, metrics, and production runbooks.",
        },
      ],
    },
    {
      slug: "fullstack-nextjs-typescript",
      title: "Full-Stack Next.js & TypeScript Mastery",
      description:
        "Build accessible, fast, SEO-friendly SaaS web apps with App Router, Server Components, Zod, and Prisma.",
      category: "Full-Stack",
      difficulty: "Beginner to Intermediate",
      hours: 28,
      modules: [
        {
          id: "fe-1",
          title: "App Router, Server vs Client Components",
          duration: "5h",
          summary: "Stream dynamic UI cleanly with Suspense.",
        },
        {
          id: "fe-2",
          title: "Design Systems & WCAG 2.2 Accessibility",
          duration: "6h",
          summary: "Keyboard navigation, focus states, and semantic markup.",
        },
        {
          id: "fe-3",
          title: "End-to-End Type Safety with Zod & DTOs",
          duration: "7h",
          summary: "Validate payloads and never leak internal DB fields.",
        },
        {
          id: "fe-4",
          title: "Testing with Vitest & Playwright",
          duration: "10h",
          summary: "Test critical user journeys before shipping.",
        },
      ],
    },
    {
      slug: "ai-systems-and-agent-engineering",
      title: "Applied AI Systems & Evaluation",
      description:
        "Design tool-calling workflows, structured outputs, retrieval pipelines, and objective eval harnesses.",
      category: "AI/ML",
      difficulty: "Advanced",
      hours: 32,
      modules: [
        {
          id: "ai-1",
          title: "Structured Outputs & Schema Guardrails",
          duration: "6h",
          summary: "Enforce deterministic tool schemas in production.",
        },
        {
          id: "ai-2",
          title: "Hybrid Search (PGVector + BM25)",
          duration: "8h",
          summary:
            "Combine semantic embeddings with full-text Postgres search.",
        },
        {
          id: "ai-3",
          title: "Automated Evals & Regression Suites",
          duration: "10h",
          summary: "Measure accuracy, latency, and cost per prompt change.",
        },
        {
          id: "ai-4",
          title: "Guardrails, Rate Limits & Cost Controls",
          duration: "8h",
          summary: "Protect production budgets and user safety.",
        },
      ],
    },
  ];

  for (const p of pathsData) {
    await prisma.learningPath.upsert({
      where: { slug: p.slug },
      update: { title: p.title, modules: p.modules, hours: p.hours },
      create: p,
    });
  }

  // 9. Seed Projects
  const projectsData = [
    {
      slug: "devther-open-cli",
      title: "DEVTHER Open CLI",
      description:
        "Command-line companion for syncing campus hackathon submissions and portfolio repos directly to DEVTHER.",
      goals:
        "Ship v1.0 with GitHub Actions integration and zero-config project verification.",
      stack: ["TypeScript", "Node.js", "Zod", "GitHub API"],
      roles: ["CLI Maintainer", "Docs Writer"],
      status: "RECRUITING",
      repoLink: "https://github.com/devther/cli",
      demoLink: "https://devther.dev/projects/devther-open-cli",
    },
    {
      slug: "campus-study-sync",
      title: "Campus Study Sync",
      description:
        "Peer study room scheduler and shared Pomodoro roadmap tracker for university CS cohorts.",
      goals: "Support 50+ university calendars with timezone-aware reminders.",
      stack: ["Next.js", "PostgreSQL", "Tailwind CSS", "Prisma"],
      roles: ["Frontend Engineer", "UI Designer"],
      status: "ACTIVE",
      repoLink: "https://github.com/devther/study-sync",
    },
    {
      slug: "pg-index-advisor",
      title: "PG Index Advisor",
      description:
        "Lightweight CLI & web visualizer that parses EXPLAIN ANALYZE JSON and recommends composite indexes.",
      goals:
        "Help student developers understand database query performance visually.",
      stack: ["Rust", "WebAssembly", "React"],
      roles: ["Rust Contributor", "QA Tester"],
      status: "SHIPPED",
      repoLink: "https://github.com/devther/pg-advisor",
    },
  ];

  for (const proj of projectsData) {
    const created = await prisma.project.upsert({
      where: { slug: proj.slug },
      update: { description: proj.description, status: proj.status },
      create: proj,
    });

    if (usersByUsername.haider) {
      await prisma.projectMember.upsert({
        where: {
          userId_projectId: {
            userId: usersByUsername.haider,
            projectId: created.id,
          },
        },
        update: {},
        create: {
          userId: usersByUsername.haider,
          projectId: created.id,
          role: "Owner",
        },
      });
    }
  }

  // 10. Seed Events
  const now = new Date();
  const daysFromNow = (days: number, durationHours = 2) => {
    const start = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000);
    return { start, end };
  };

  const eventsData = [
    {
      slug: "global-campus-to-industry-hackathon",
      title: "Global Campus-to-Industry Weekend Hackathon",
      description:
        "48-hour open build sprint pairing university students with industry mentors to ship production-ready tools.",
      category: "Hackathon",
      organizerName: "DEVTHER Community",
      startTime: daysFromNow(7, 48).start,
      endTime: daysFromNow(7, 48).end,
      timezone: "UTC",
      location: "Online · DEVTHER Discord & Stage",
      isOnline: true,
      capacity: 500,
    },
    {
      slug: "system-design-live-teardown",
      title: "System Design Live Teardown: Designing Rate Limiters & Queues",
      description:
        "Interactive architecture walkthrough with Maya Lin covering token buckets, Redis/Postgres trade-offs, and interview tips.",
      category: "Workshop",
      organizerName: "CloudScale Systems",
      startTime: daysFromNow(12, 2).start,
      endTime: daysFromNow(12, 2).end,
      timezone: "UTC",
      location: "Online · Zoom Stage",
      isOnline: true,
      capacity: 150,
    },
    {
      slug: "berlin-early-career-builders-meetup",
      title: "Berlin Early-Career Builders & Recruiters Meetup",
      description:
        "Lightning demos from recent grads, portfolio critiques, and informal networking with hiring engineering managers.",
      category: "Meetup",
      organizerName: "Vercel Labs Berlin",
      startTime: daysFromNow(20, 3).start,
      endTime: daysFromNow(20, 3).end,
      timezone: "Europe/Berlin",
      location: "Torstraße 105, Berlin & Livestream",
      isOnline: false,
      capacity: 80,
    },
  ];

  for (const ev of eventsData) {
    await prisma.event.upsert({
      where: { slug: ev.slug },
      update: { title: ev.title, capacity: ev.capacity },
      create: ev,
    });
  }

  console.log("DEVTHER seeding completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

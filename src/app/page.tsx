import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, Heart, MessageSquare, CheckCircle2 } from "lucide-react";
import { prisma } from "@/infrastructure/database/prisma";
import { BrandLogo } from "@/shared/ui/brand-logo";
import { ThemeToggle } from "@/shared/ui/theme-toggle";

export const metadata = {
  title: "DEVTHER — From Campus to Industry",
  description:
    "Development in the Space of Unlimited Possibilities. Global student-to-industry network for communities, Q&A, internships, mentorship, projects, and events.",
};

async function LiveFeedPreview() {
  const posts = await prisma.post.findMany({
    orderBy: { createdAt: "desc" },
    take: 3,
    include: {
      author: {
        select: {
          name: true,
          image: true,
          profile: { select: { username: true } },
        },
      },
      _count: { select: { votes: true, comments: true } },
      question: { select: { id: true } },
    },
  });

  if (posts.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
        Discussions and builds will appear here as members publish.
      </div>
    );
  }

  return (
    <div className="grid gap-2.5">
      {posts.map((post) => (
        <Link
          key={post.id}
          href={post.question ? `/questions/${post.question.id}` : "/feed"}
          className="group rounded-2xl border border-border bg-card text-card-foreground hover-lift p-5 block"
        >
          <div className="flex items-center gap-2 text-xs text-muted-foreground min-w-0">
            <div className="size-6 rounded-full overflow-hidden bg-muted grid place-items-center shrink-0 font-semibold text-[10px] text-foreground">
              {post.author.name[0]?.toUpperCase() || "D"}
            </div>
            <span className="text-foreground font-medium shrink-0">
              {post.author.name}
            </span>
            {post.author.profile?.username && (
              <span className="truncate mono">@{post.author.profile.username}</span>
            )}
          </div>
          <h3 className="mt-2 text-[17px] leading-snug group-hover:underline underline-offset-4">
            {post.title}
          </h3>
          <p className="mt-1.5 text-sm text-muted-foreground line-clamp-2 leading-relaxed">
            {post.content}
          </p>
          <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground mono">
            <span className="inline-flex items-center gap-1">
              <Heart className="size-3.5" />
              {post._count.votes}
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="size-3.5" />
              {post._count.comments}
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}

async function FeaturedCommunitiesPreview() {
  const communities = await prisma.community.findMany({
    take: 3,
    orderBy: { lastActivityAt: "desc" },
    include: { _count: { select: { members: true } } },
  });

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {communities.map((c) => (
        <Link
          key={c.id}
          href={`/communities/${c.slug}`}
          className="rounded-2xl border border-border bg-card p-5 hover-lift flex flex-col gap-2.5"
        >
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary/15 text-primary grid place-items-center font-bold">
              {c.name[0]}
            </div>
            <div className="min-w-0">
              <div className="font-semibold truncate">{c.name}</div>
              <div className="text-xs mono text-muted-foreground">c/{c.slug}</div>
            </div>
          </div>
          <p className="text-sm text-muted-foreground line-clamp-2">
            {c.description}
          </p>
          <div className="mt-auto text-xs text-muted-foreground mono pt-1">
            {c._count.members} members · {c.category}
          </div>
        </Link>
      ))}
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="border-b border-border backdrop-blur sticky top-0 z-20 bg-background/85">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 h-14 flex items-center justify-between">
          <Link href="/" aria-label="DEVTHER">
            <BrandLogo size={28} />
          </Link>

          <nav className="flex items-center gap-1.5">
            <div className="hidden md:flex items-center gap-1 mr-2">
              <Link
                href="/feed"
                className="px-2.5 py-1.5 text-sm text-muted-foreground hover:text-foreground rounded-md hover:bg-accent/60 transition-colors"
              >
                Feed
              </Link>
              <Link
                href="/communities"
                className="px-2.5 py-1.5 text-sm text-muted-foreground hover:text-foreground rounded-md hover:bg-accent/60 transition-colors"
              >
                Communities
              </Link>
              <Link
                href="/questions"
                className="px-2.5 py-1.5 text-sm text-muted-foreground hover:text-foreground rounded-md hover:bg-accent/60 transition-colors"
              >
                Q&amp;A
              </Link>
              <Link
                href="/opportunities"
                className="px-2.5 py-1.5 text-sm text-muted-foreground hover:text-foreground rounded-md hover:bg-accent/60 transition-colors"
              >
                Jobs
              </Link>
              <Link
                href="/mentors"
                className="px-2.5 py-1.5 text-sm text-muted-foreground hover:text-foreground rounded-md hover:bg-accent/60 transition-colors"
              >
                Mentors
              </Link>
            </div>

            <ThemeToggle />

            <Link
              href="/feed"
              className="inline-flex items-center justify-center rounded-full font-semibold hover:bg-accent hover:text-accent-foreground h-8 px-3 text-xs md:hidden"
            >
              Browse
            </Link>
            <Link
              href="/auth"
              className="hidden sm:inline-flex items-center justify-center rounded-full font-semibold hover:bg-accent hover:text-accent-foreground h-8 px-3.5 text-xs"
            >
              Log in
            </Link>
            <Link
              href="/auth?mode=signup"
              className="inline-flex items-center justify-center rounded-full font-semibold bg-primary text-primary-foreground hover:bg-primary/90 h-8 px-3.5 text-xs"
            >
              Join
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border">
          <div className="max-w-6xl mx-auto px-5 sm:px-6 pt-14 sm:pt-24 pb-14 sm:pb-24">
            <div className="inline-flex items-center gap-2 text-xs mono text-muted-foreground mb-5">
              <span className="size-2 rounded-full bg-primary" />
              <span>GLOBAL STUDENT-TO-INDUSTRY NETWORK</span>
            </div>

            <h1 className="max-w-5xl">
              From Campus to <span className="text-primary">Industry</span>.
            </h1>

            <div className="mt-10 sm:mt-14 lg:grid lg:grid-cols-[minmax(0,1fr)_27rem] lg:gap-16 lg:items-start">
              <div>
                <div className="space-y-4 text-[17px] sm:text-lg leading-relaxed text-muted-foreground max-w-xl">
                  <p className="text-foreground font-medium">
                    Development in the Space of Unlimited Possibilities.
                  </p>
                  <p>
                    DEVTHER brings students, graduates, industry engineers,
                    mentors, universities, and verified companies into one
                    focused workspace—replacing scattered chats and vanity feeds
                    with real knowledge and real opportunities.
                  </p>
                  <p>
                    Join technical and university communities, ask searchable
                    questions, follow structured roadmaps, ship collaborative
                    projects, and apply to verified roles.
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    href="/auth?mode=signup"
                    className="inline-flex items-center justify-center gap-2 rounded-full font-semibold bg-primary text-primary-foreground hover:bg-primary/90 h-12 px-7 text-[15px] transition-transform active:scale-[0.98]"
                  >
                    Start building in the open
                    <ArrowRight className="size-4" />
                  </Link>
                  <Link
                    href="/communities"
                    className="inline-flex items-center justify-center gap-2 rounded-full font-semibold border border-foreground/25 bg-transparent hover:border-foreground/60 hover:bg-accent hover:text-accent-foreground h-12 px-7 text-[15px] transition-colors"
                  >
                    Explore communities
                  </Link>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">
                  Free for students and builders, no ads. Browse everything
                  without an account.
                </p>
              </div>

              {/* Right Live Feed */}
              <div className="mt-12 lg:mt-0">
                <div className="flex items-baseline justify-between mb-3">
                  <div className="text-sm font-semibold">
                    In the feed right now
                  </div>
                  <Link
                    href="/feed"
                    className="text-sm font-semibold underline underline-offset-4 decoration-foreground/30 hover:decoration-foreground"
                  >
                    Open the feed
                  </Link>
                </div>
                <Suspense
                  fallback={
                    <div className="space-y-2.5">
                      {[1, 2, 3].map((i) => (
                        <div
                          key={i}
                          className="h-28 rounded-2xl border border-border bg-muted/40 animate-pulse"
                        />
                      ))}
                    </div>
                  }
                >
                  <LiveFeedPreview />
                </Suspense>
              </div>
            </div>
          </div>
        </section>

        {/* What is DEVTHER */}
        <section className="border-b border-border">
          <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-24 lg:grid lg:grid-cols-[19rem_minmax(0,1fr)] lg:gap-x-16">
            <div className="mb-7 lg:mb-0">
              <h2 className="text-2xl sm:text-3xl">What is DEVTHER?</h2>
            </div>
            <div className="min-w-0">
              <p className="text-[17px] leading-relaxed text-muted-foreground max-w-2xl">
                <strong className="text-foreground">
                  DEVTHER is a professional development and collaboration network
                </strong>{" "}
                connecting academic learning with real industry expectations.
                Useful, searchable knowledge over vanity metrics.
              </p>

              <div className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-3">
                <div className="border-t-2 border-foreground pt-4">
                  <div className="font-semibold text-[17px]">
                    Builder profile
                  </div>
                  <p className="mt-1.5 text-[15px] text-muted-foreground leading-relaxed">
                    Your skills, education, shipped projects, and Q&amp;A
                    contributions in one privacy-controlled link.
                  </p>
                </div>
                <div className="border-t-2 border-foreground pt-4">
                  <div className="font-semibold text-[17px]">
                    Communities &amp; Q&amp;A
                  </div>
                  <p className="mt-1.5 text-[15px] text-muted-foreground leading-relaxed">
                    Public, restricted, and university spaces paired with
                    searchable technical questions and accepted answers.
                  </p>
                </div>
                <div className="border-t-2 border-foreground pt-4">
                  <div className="font-semibold text-[17px]">
                    Careers &amp; mentorship
                  </div>
                  <p className="mt-1.5 text-[15px] text-muted-foreground leading-relaxed">
                    Verified internships, graduate roles, structured learning
                    roadmaps, and 1:1 industry mentorship.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Communities */}
        <section className="border-b border-border">
          <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20 space-y-6">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <h2 className="text-2xl sm:text-3xl">Active communities</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Focused rooms for stacks, universities, and career tracks.
                </p>
              </div>
              <Link
                href="/communities"
                className="text-sm font-semibold underline underline-offset-4 decoration-foreground/30 hover:decoration-foreground shrink-0"
              >
                All communities →
              </Link>
            </div>
            <Suspense
              fallback={
                <div className="grid gap-4 sm:grid-cols-3">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-36 rounded-2xl border border-border bg-muted/40 animate-pulse"
                    />
                  ))}
                </div>
              }
            >
              <FeaturedCommunitiesPreview />
            </Suspense>
          </div>
        </section>

        {/* Principles / CTA */}
        <section>
          <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-3 max-w-xl">
              <h2 className="text-2xl sm:text-3xl">
                Ready to bridge campus and industry?
              </h2>
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-primary shrink-0" />
                  <span>Free core participation for students and graduates</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-primary shrink-0" />
                  <span>Verified employers and transparent role listings</span>
                </li>
              </ul>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/auth?mode=signup"
                className="inline-flex items-center justify-center rounded-full font-semibold bg-primary text-primary-foreground hover:bg-primary/90 h-11 px-6 text-sm"
              >
                Create free account
              </Link>
              <Link
                href="/opportunities"
                className="inline-flex items-center justify-center rounded-full font-semibold border border-foreground/25 hover:border-foreground/60 hover:bg-accent h-11 px-6 text-sm"
              >
                Browse opportunities
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-10">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 flex flex-col sm:flex-row justify-between items-center gap-6 text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <BrandLogo size={20} />
            <span className="mono">© 2026 DEVTHER</span>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/explore" className="hover:text-foreground transition-colors">
              Explore
            </Link>
            <Link href="/about" className="hover:text-foreground transition-colors">
              About
            </Link>
            <Link href="/privacy" className="hover:text-foreground transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-foreground transition-colors">
              Terms
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

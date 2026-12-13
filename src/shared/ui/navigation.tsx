"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import {
  Home,
  Users,
  MessageSquare,
  Briefcase,
  Rocket,
  HelpCircle,
  BookOpen,
  Calendar,
  Sparkles,
  Bell,
  Bookmark,
  Settings,
  Search,
  Menu,
  X,
  ChevronDown,
  Shield,
  Compass,
  LogOut,
  User as UserIcon,
} from "lucide-react";
import { BrandLogo } from "@/shared/ui/brand-logo";
import { ThemeToggle } from "@/shared/ui/theme-toggle";
import { Button } from "@/shared/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { authClient } from "@/shared/auth/auth-client";
import { cn } from "@/shared/lib/utils";

export interface NavUserContext {
  id: string;
  name: string;
  email: string;
  image: string | null;
  username: string | null;
  roles: string[];
  unreadNotifications: number;
}

const primaryNav = [
  { label: "Feed", href: "/feed", icon: Home },
  { label: "Communities", href: "/communities", icon: Users },
  { label: "Q&A", href: "/questions", icon: HelpCircle },
  { label: "Jobs", href: "/opportunities", icon: Briefcase },
  { label: "Projects", href: "/projects", icon: Rocket },
  { label: "Chat", href: "/messages", aliases: ["/chat"], icon: MessageSquare },
];

const secondaryNav = [
  { label: "Mentors", href: "/mentors", icon: Sparkles, desc: "1:1 guidance from engineers" },
  { label: "Learning", href: "/learning", icon: BookOpen, desc: "Structured career roadmaps" },
  { label: "Events", href: "/events", icon: Calendar, desc: "Workshops, hackathons & meetups" },
  { label: "Explore", href: "/explore", icon: Compass, desc: "Global discovery across DEVTHER" },
  { label: "Bookmarks", href: "/bookmarks", icon: Bookmark, desc: "Saved posts & opportunities" },
];

const mobileBottomNav = [
  { label: "Feed", href: "/feed", icon: Home },
  { label: "Q&A", href: "/questions", icon: HelpCircle },
  { label: "Jobs", href: "/opportunities", icon: Briefcase },
  { label: "Communities", href: "/communities", icon: Users },
  { label: "Chat", href: "/messages", aliases: ["/chat"], icon: MessageSquare },
];

function isRouteActive(pathname: string, href: string, aliases?: string[]) {
  if (pathname === href || pathname.startsWith(`${href}/`)) return true;
  if (aliases?.some((a) => pathname === a || pathname.startsWith(`${a}/`))) return true;
  return false;
}

export function GlobalSearchBar({ className }: { className?: string }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any>(null);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/v1/search?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data);
          setOpen(true);
        }
      } catch {
        // Ignore transient search errors
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  const hasAnyResults =
    results &&
    ((results.users?.length || 0) > 0 ||
      (results.communities?.length || 0) > 0 ||
      (results.posts?.length || 0) > 0 ||
      (results.jobs?.length || 0) > 0);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div className="relative">
        <Search className="size-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        <input
          type="search"
          value={query}
          onFocus={() => results && setOpen(true)}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search answers, people, jobs…"
          className="h-9 sm:h-8 w-full pl-8 pr-7 text-base sm:text-sm rounded-md bg-muted border border-border/60 focus:outline-none focus:ring-1 focus:ring-ring placeholder:text-muted-foreground"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              setResults(null);
              setOpen(false);
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {open && results && (
        <div className="absolute top-10 right-0 w-[min(24rem,90vw)] z-50 rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl max-h-[420px] overflow-y-auto p-2 space-y-3">
          {results.communities?.length > 0 && (
            <div className="space-y-1">
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mono">
                Communities
              </div>
              {results.communities.map((c: any) => (
                <Link
                  key={c.id}
                  href={`/communities/${c.slug}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-accent transition-colors"
                >
                  <div className="size-7 rounded-lg bg-primary/15 text-primary grid place-items-center text-xs font-bold shrink-0">
                    {c.name[0]}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{c.name}</div>
                    <div className="text-[11px] text-muted-foreground mono truncate">
                      c/{c.slug} · {c.category}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {results.posts?.length > 0 && (
            <div className="space-y-1">
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mono">
                Posts &amp; Q&amp;A
              </div>
              {results.posts.map((p: any) => (
                <Link
                  key={p.id}
                  href={p.question ? `/questions/${p.question.id}` : `/feed?highlight=${p.id}`}
                  onClick={() => setOpen(false)}
                  className="block px-2.5 py-2 rounded-lg hover:bg-accent transition-colors"
                >
                  <div className="text-sm font-medium line-clamp-1">{p.title}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {p.type} · by {p.author?.name || "Member"}
                  </div>
                </Link>
              ))}
            </div>
          )}

          {results.jobs?.length > 0 && (
            <div className="space-y-1">
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mono">
                Opportunities
              </div>
              {results.jobs.map((j: any) => (
                <Link
                  key={j.id}
                  href={`/opportunities/${j.slug}`}
                  onClick={() => setOpen(false)}
                  className="block px-2.5 py-2 rounded-lg hover:bg-accent transition-colors"
                >
                  <div className="text-sm font-medium line-clamp-1">{j.title}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {j.organization?.name} · {j.location}
                  </div>
                </Link>
              ))}
            </div>
          )}

          {results.users?.length > 0 && (
            <div className="space-y-1">
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mono">
                People
              </div>
              {results.users.map((profile: any) => (
                <Link
                  key={profile.id}
                  href={`/u/${profile.username}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-accent transition-colors"
                >
                  <Avatar className="size-7">
                    <AvatarImage src={profile.user?.image || undefined} />
                    <AvatarFallback className="text-[10px]">
                      {(profile.user?.name || profile.username)[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">
                      {profile.user?.name || profile.username}
                    </div>
                    <div className="text-[11px] text-muted-foreground mono truncate">
                      @{profile.username}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {!hasAnyResults && (
            <div className="p-4 text-center text-xs text-muted-foreground">
              No matches found for &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function PlatformShellNav({ user }: { user: NavUserContext | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const closeMenus = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", closeMenus);
    return () => document.removeEventListener("mousedown", closeMenus);
  }, []);

  const isAdmin =
    user?.roles?.some((r) =>
      ["PLATFORM_ADMIN", "SUPER_ADMIN", "COMMUNITY_MOD"].includes(r)
    ) ?? false;

  const isSecondaryActive = secondaryNav.some((item) =>
    isRouteActive(pathname, item.href)
  );

  const handleSignOut = async () => {
    await authClient.signOut();
    setUserMenuOpen(false);
    setMobileOpen(false);
    router.push("/");
    router.refresh();
  };

  return (
    <>
      <header className="h-14 border-b border-border flex items-center gap-2 px-3 sm:px-4 sticky top-0 bg-background/85 backdrop-blur z-30">
        {/* Mobile Hamburger */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Open navigation menu"
          onClick={() => setMobileOpen(true)}
          className="md:hidden size-9"
        >
          <Menu className="size-5" />
        </Button>

        {/* Brand */}
        <Link href="/" aria-label="DEVTHER Home" className="shrink-0">
          <BrandLogo size={24} />
        </Link>

        {/* Desktop Primary Pill Nav */}
        <nav className="hidden md:flex items-center gap-1 ml-3">
          {primaryNav.map((item) => {
            const active = isRouteActive(pathname, item.href, item.aliases);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold transition-colors",
                  active
                    ? "text-background bg-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent"
                )}
              >
                <item.icon className="size-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {/* More Ecosystem Modules Dropdown */}
          <div ref={moreRef} className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen((p) => !p)}
              className={cn(
                "relative inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-semibold transition-colors cursor-pointer",
                isSecondaryActive
                  ? "text-background bg-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              )}
            >
              <span>More</span>
              <ChevronDown className={cn("size-3.5 transition-transform", moreOpen && "rotate-180")} />
            </button>

            {moreOpen && (
              <div className="absolute left-0 top-11 w-64 rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl p-1.5 z-50">
                {secondaryNav.map((item) => {
                  const active = isRouteActive(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMoreOpen(false)}
                      className={cn(
                        "flex items-start gap-3 p-2.5 rounded-xl transition-colors",
                        active ? "bg-accent text-foreground" : "hover:bg-accent/70"
                      )}
                    >
                      <item.icon className="size-4 mt-0.5 text-primary shrink-0" />
                      <div>
                        <div className="text-sm font-semibold leading-none">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-1">
                          {item.desc}
                        </div>
                      </div>
                    </Link>
                  );
                })}
                {isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setMoreOpen(false)}
                    className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-accent/70 transition-colors border-t border-border mt-1 pt-2.5"
                  >
                    <Shield className="size-4 mt-0.5 text-primary shrink-0" />
                    <div>
                      <div className="text-sm font-semibold leading-none">
                        Admin &amp; Moderation
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-1">
                        Reports, verifications &amp; audit logs
                      </div>
                    </div>
                  </Link>
                )}
              </div>
            )}
          </div>
        </nav>

        <div className="flex-1" />

        {/* Desktop Search */}
        <GlobalSearchBar className="hidden sm:block w-52 lg:w-64" />

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* Auth / User Menu */}
        {user ? (
          <div className="flex items-center gap-1.5">
            <Link
              href="/notifications"
              aria-label="Notifications"
              className="relative inline-flex items-center justify-center size-9 rounded-full hover:bg-accent transition-colors"
            >
              <Bell className="size-4" />
              {user.unreadNotifications > 0 && (
                <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary ring-2 ring-background" />
              )}
            </Link>

            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((p) => !p)}
                className="inline-flex items-center gap-2 rounded-full pl-1 pr-2.5 py-1 hover:bg-accent transition-colors cursor-pointer"
              >
                <Avatar className="size-7">
                  <AvatarImage src={user.image || undefined} />
                  <AvatarFallback className="text-xs font-semibold bg-primary/15 text-primary">
                    {user.name[0]?.toUpperCase() || "U"}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden lg:inline text-xs font-semibold max-w-[110px] truncate">
                  {user.username ? `@${user.username}` : user.name}
                </span>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-11 w-56 rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl p-1.5 z-50 space-y-0.5">
                  <div className="px-3 py-2 border-b border-border mb-1">
                    <div className="text-sm font-semibold truncate">{user.name}</div>
                    <div className="text-xs text-muted-foreground truncate mono">
                      {user.username ? `@${user.username}` : user.email}
                    </div>
                  </div>
                  <Link
                    href={user.username ? `/u/${user.username}` : "/onboarding"}
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-xl hover:bg-accent transition-colors"
                  >
                    <UserIcon className="size-4 text-muted-foreground" />
                    <span>{user.username ? "My Profile" : "Complete Onboarding"}</span>
                  </Link>
                  <Link
                    href="/bookmarks"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-xl hover:bg-accent transition-colors"
                  >
                    <Bookmark className="size-4 text-muted-foreground" />
                    <span>Bookmarks</span>
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-xl hover:bg-accent transition-colors"
                  >
                    <Settings className="size-4 text-muted-foreground" />
                    <span>Settings &amp; Privacy</span>
                  </Link>
                  {isAdmin && (
                    <Link
                      href="/admin"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-xl hover:bg-accent transition-colors"
                    >
                      <Shield className="size-4 text-primary" />
                      <span>Admin Console</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-xl text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                  >
                    <LogOut className="size-4" />
                    <span>Log out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <Link
            href="/auth?mode=signup"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-[color,background-color,border-color,transform] active:scale-[0.98] bg-primary text-primary-foreground hover:bg-primary/90 h-8 text-xs px-4 shrink-0"
          >
            Sign up · Log in
          </Link>
        )}
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-72 bg-background border-r border-border p-4 flex flex-col gap-4 z-50 overflow-y-auto">
            <div className="flex items-center justify-between">
              <Link href="/" onClick={() => setMobileOpen(false)}>
                <BrandLogo size={24} />
              </Link>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
              >
                <X className="size-5" />
              </Button>
            </div>

            <GlobalSearchBar />

            <div className="space-y-1">
              {[...primaryNav, ...secondaryNav].map((item) => {
                const active = isRouteActive(pathname, item.href, (item as any).aliases);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors",
                      active
                        ? "bg-foreground text-background"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent"
                    )}
                  >
                    <item.icon className="size-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-primary hover:bg-accent"
                >
                  <Shield className="size-4" />
                  <span>Admin Console</span>
                </Link>
              )}
            </div>

            <div className="mt-auto pt-4 border-t border-border space-y-2">
              {user ? (
                <>
                  <Link
                    href={user.username ? `/u/${user.username}` : "/onboarding"}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-accent text-sm font-medium"
                  >
                    <UserIcon className="size-4" />
                    <span>{user.name}</span>
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-accent text-sm font-medium"
                  >
                    <Settings className="size-4" />
                    <span>Settings</span>
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSignOut}
                    className="w-full"
                  >
                    Log out
                  </Button>
                </>
              ) : (
                <Link
                  href="/auth?mode=signup"
                  onClick={() => setMobileOpen(false)}
                  className="w-full inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground h-10 text-sm font-semibold"
                >
                  Sign up · Log in
                </Link>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-[calc(4.25rem+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] bg-background/90 backdrop-blur-md border-t border-border z-40 flex items-stretch">
        {mobileBottomNav.map((item) => {
          const active = isRouteActive(pathname, item.href, item.aliases);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex-1 flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors active:scale-[0.96]",
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-8 rounded-full bg-primary"
                />
              )}
              <item.icon className="size-[22px]" />
              <span className="tracking-tight">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}

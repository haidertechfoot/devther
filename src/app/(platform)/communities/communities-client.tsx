"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Search, Users, Lock, Globe, ShieldCheck, X, Loader2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Badge } from "@/shared/ui/badge";
import { cn } from "@/shared/lib/utils";

export interface CommunityCardItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  category: string;
  visibility: string;
  lastActivityAt: string;
  memberCount: number;
  postCount: number;
  membershipRole: string | null;
}

const AVATAR_TONES = [
  "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  "bg-violet-500/15 text-violet-700 dark:text-violet-400",
  "bg-sky-500/15 text-sky-700 dark:text-sky-400",
  "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  "bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-400",
  "bg-rose-500/15 text-rose-700 dark:text-rose-400",
];

const CATEGORIES = ["ALL", "Career", "Development", "Infrastructure", "AI/ML", "Academic", "Security"];

export function CommunitiesClient({
  initialCommunities,
  isAuthenticated,
}: {
  initialCommunities: CommunityCardItem[];
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [communities, setCommunities] = useState(initialCommunities);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("ALL");
  const [busySlug, setBusySlug] = useState<string | null>(null);

  // Create modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [newCategory, setNewCategory] = useState("Development");
  const [visibility, setVisibility] = useState<"PUBLIC" | "RESTRICTED" | "PRIVATE">("PUBLIC");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = communities.filter((c) => {
    const matchesCategory = category === "ALL" || c.category === category;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.slug.toLowerCase().includes(q) ||
      (c.description || "").toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  const handleJoinToggle = async (
    e: React.MouseEvent,
    comm: CommunityCardItem
  ) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      router.push(`/auth?redirect=${encodeURIComponent("/communities")}`);
      return;
    }

    setBusySlug(comm.slug);
    try {
      const isMember = Boolean(comm.membershipRole);
      const res = await fetch(`/api/v1/communities/${comm.slug}/membership`, {
        method: isMember ? "DELETE" : "POST",
      });
      if (res.ok) {
        const json = await res.json();
        const nextRole = json.data?.role ?? null;
        setCommunities((prev) =>
          prev.map((item) =>
            item.slug === comm.slug
              ? {
                  ...item,
                  membershipRole: nextRole,
                  memberCount: isMember
                    ? Math.max(0, item.memberCount - 1)
                    : item.memberCount + 1,
                }
              : item
          )
        );
      }
    } finally {
      setBusySlug(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setCreating(true);
    try {
      const normalizedSlug =
        slug.trim() ||
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");

      const res = await fetch("/api/v1/communities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug: normalizedSlug,
          description,
          category: newCategory,
          visibility,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error?.message || "Could not create community.");
        setCreating(false);
        return;
      }

      const created: CommunityCardItem = {
        id: json.data.id,
        name: json.data.name,
        slug: json.data.slug,
        description: json.data.description,
        category: json.data.category,
        visibility: json.data.visibility,
        lastActivityAt: json.data.lastActivityAt,
        memberCount: 1,
        postCount: 0,
        membershipRole: "OWNER",
      };
      setCommunities((prev) => [created, ...prev]);
      setModalOpen(false);
      setName("");
      setSlug("");
      setDescription("");
    } catch {
      setFormError("Network error while creating community.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
            Communities
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-md">
            Small rooms run by the people who started them. Some open, some by
            request.
          </p>
        </div>

        <div className="shrink-0">
          <Button
            type="button"
            onClick={() => {
              if (!isAuthenticated) {
                router.push(`/auth?redirect=${encodeURIComponent("/communities")}`);
                return;
              }
              setModalOpen(true);
            }}
          >
            <Plus className="size-4" />
            <span className="hidden sm:inline">New community</span>
          </Button>
        </div>
      </div>

      {/* Guest Browsing Banner */}
      {!isAuthenticated && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border bg-card/70 px-4 py-3.5">
          <p className="text-sm text-muted-foreground">
            <span className="mr-2 text-foreground/80">Browsing as guest</span>
            Public rooms are readable without an account. Joining or creating a room takes a profile.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              onClick={() => router.push("/auth?mode=signup")}
            >
              Create a profile
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => router.push("/auth")}
            >
              Log in
            </Button>
          </div>
        </div>
      )}

      {/* Search & Category Filters */}
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stacks, universities, or topics…"
            className="pl-9 bg-muted/40"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer",
                category === cat
                  ? "bg-foreground text-background"
                  : "bg-secondary text-secondary-foreground hover:bg-accent"
              )}
            >
              {cat === "ALL" ? "All rooms" : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Communities Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center space-y-2">
          <p className="font-semibold">No communities match your filter</p>
          <p className="text-sm text-muted-foreground">
            Try clearing your search or start a new room for this topic.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((community, idx) => {
            const tone = AVATAR_TONES[idx % AVATAR_TONES.length];
            const isJoined = community.membershipRole && community.membershipRole !== "PENDING";
            const isPending = community.membershipRole === "PENDING";

            return (
              <Link
                key={community.id}
                href={`/communities/${community.slug}`}
                className="group block"
              >
                <div
                  data-slot="card"
                  className="rounded-2xl bg-card text-card-foreground p-5 min-h-44 h-full flex flex-col gap-3 border border-border hover-lift hover:bg-surface-2"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={cn(
                        "size-12 rounded-xl grid place-items-center font-semibold text-lg shrink-0",
                        tone
                      )}
                    >
                      {community.name[0]?.toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold truncate group-hover:underline underline-offset-4">
                          {community.name}
                        </span>
                      </div>
                      <div className="text-xs mono text-muted-foreground truncate">
                        c/{community.slug}
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant={isJoined ? "outline" : "secondary"}
                      size="sm"
                      disabled={busySlug === community.slug}
                      onClick={(e) => handleJoinToggle(e, community)}
                      className="shrink-0"
                    >
                      {busySlug === community.slug
                        ? "…"
                        : isJoined
                        ? "Joined"
                        : isPending
                        ? "Requested"
                        : community.visibility === "PUBLIC"
                        ? "Join"
                        : "Request"}
                    </Button>
                  </div>

                  <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                    {community.description}
                  </p>

                  <div className="mt-auto flex items-center justify-between gap-2 text-xs text-muted-foreground pt-1">
                    <div className="flex items-center gap-3 mono">
                      <span className="inline-flex items-center gap-1">
                        <Users className="size-3.5" />
                        {community.memberCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        {community.visibility === "PUBLIC" ? (
                          <Globe className="size-3" />
                        ) : community.visibility === "RESTRICTED" ? (
                          <ShieldCheck className="size-3" />
                        ) : (
                          <Lock className="size-3" />
                        )}
                        {community.visibility.toLowerCase()}
                      </span>
                    </div>
                    <Badge variant="secondary" className="text-[10px]">
                      {community.category}
                    </Badge>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Create Community Dialog */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-card p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Start a new community</h2>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setModalOpen(false)}
              >
                <X className="size-4" />
              </Button>
            </div>

            {formError && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Community name</label>
                <Input
                  required
                  placeholder="e.g. Rust Systems Lab"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!slug) {
                      // auto preview
                    }
                  }}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Slug (URL)</label>
                <Input
                  placeholder="rust-systems-lab"
                  className="mono"
                  value={slug}
                  onChange={(e) =>
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {CATEGORIES.filter((c) => c !== "ALL").map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Visibility</label>
                  <select
                    value={visibility}
                    onChange={(e) =>
                      setVisibility(e.target.value as "PUBLIC" | "RESTRICTED" | "PRIVATE")
                    }
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="PUBLIC">Public</option>
                    <option value="RESTRICTED">Restricted</option>
                    <option value="PRIVATE">Private</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Description</label>
                <Textarea
                  required
                  placeholder="What do members build, learn, or discuss here?"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={creating}>
                  {creating && <Loader2 className="size-4 animate-spin" />}
                  Create room
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

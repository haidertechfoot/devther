"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUp,
  Bookmark,
  MessageSquare,
  Flag,
  Code2,
  Pin,
  Loader2,
  Send,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Badge } from "@/shared/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { cn } from "@/shared/lib/utils";

export interface FeedPostItem {
  id: string;
  type: string;
  title: string;
  content: string;
  codeSnippet: string | null;
  tags: string[];
  isPinned: boolean;
  createdAt: string;
  author: {
    id: string;
    name: string;
    image: string | null;
    profile: { username: string; headline: string | null; status: string | null } | null;
  };
  community: { id: string; name: string; slug: string } | null;
  score: number;
  userVote: number;
  isBookmarked: boolean;
  commentCount: number;
  question: { id: string; acceptedAnswerId: string | null } | null;
}

export function FeedClient({
  initialPosts,
  communities,
  defaultCommunityId,
  isAuthenticated,
}: {
  initialPosts: FeedPostItem[];
  communities: Array<{ id: string; name: string; slug: string }>;
  defaultCommunityId?: string;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [posts, setPosts] = useState(initialPosts);
  const [sortMode, setSortMode] = useState<"latest" | "top">("latest");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");

  // Composer state
  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [postType, setPostType] = useState<"DISCUSSION" | "SHOWCASE" | "RESOURCE" | "ANNOUNCEMENT">("DISCUSSION");
  const [communityId, setCommunityId] = useState(defaultCommunityId || "");
  const [tagsRaw, setTagsRaw] = useState("");
  const [codeSnippet, setCodeSnippet] = useState("");
  const [showCode, setShowCode] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [composerError, setComposerError] = useState<string | null>(null);

  // Comments state
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, any[]>>({});
  const [commentDraft, setCommentDraft] = useState("");
  const [sendingComment, setSendingComment] = useState(false);
  const [reportNotice, setReportNotice] = useState<string | null>(null);

  const visiblePosts = [...posts]
    .filter((p) => typeFilter === "ALL" || p.type === typeFilter)
    .sort((a, b) => {
      if (sortMode === "top") return b.score - a.score;
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      router.push(`/auth?redirect=${encodeURIComponent("/feed")}`);
      return;
    }

    setComposerError(null);
    setPublishing(true);
    try {
      const tags = tagsRaw
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await fetch("/api/v1/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content,
          type: postType,
          communityId: communityId || null,
          tags,
          codeSnippet: showCode && codeSnippet.trim() ? codeSnippet : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setComposerError(json.error?.message || "Failed to publish post.");
        setPublishing(false);
        return;
      }

      const newItem: FeedPostItem = {
        ...json.data,
        createdAt: json.data.createdAt,
        score: 0,
        userVote: 0,
        isBookmarked: false,
        commentCount: 0,
        question: null,
      };
      setPosts((prev) => [newItem, ...prev]);
      setTitle("");
      setContent("");
      setTagsRaw("");
      setCodeSnippet("");
      setShowCode(false);
      setComposerOpen(false);
    } catch {
      setComposerError("Network error while publishing.");
    } finally {
      setPublishing(false);
    }
  };

  const handleVote = async (postId: string) => {
    if (!isAuthenticated) {
      router.push(`/auth?redirect=${encodeURIComponent("/feed")}`);
      return;
    }
    const res = await fetch(`/api/v1/posts/${postId}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value: 1 }),
    });
    if (res.ok) {
      const json = await res.json();
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, score: json.data.score, userVote: json.data.userVote }
            : p
        )
      );
    }
  };

  const handleBookmark = async (postId: string) => {
    if (!isAuthenticated) {
      router.push(`/auth?redirect=${encodeURIComponent("/feed")}`);
      return;
    }
    const res = await fetch(`/api/v1/posts/${postId}/bookmark`, {
      method: "POST",
    });
    if (res.ok) {
      const json = await res.json();
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, isBookmarked: json.data.isBookmarked } : p
        )
      );
    }
  };

  const toggleComments = async (postId: string) => {
    if (openCommentsPostId === postId) {
      setOpenCommentsPostId(null);
      return;
    }
    setOpenCommentsPostId(postId);
    if (!commentsByPost[postId]) {
      const res = await fetch(`/api/v1/posts/${postId}/comments`);
      if (res.ok) {
        const json = await res.json();
        setCommentsByPost((prev) => ({ ...prev, [postId]: json.data || [] }));
      }
    }
  };

  const submitComment = async (postId: string) => {
    if (!isAuthenticated) {
      router.push(`/auth?redirect=${encodeURIComponent("/feed")}`);
      return;
    }
    if (!commentDraft.trim()) return;
    setSendingComment(true);
    try {
      const res = await fetch(`/api/v1/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: commentDraft }),
      });
      if (res.ok) {
        const json = await res.json();
        setCommentsByPost((prev) => ({
          ...prev,
          [postId]: [...(prev[postId] || []), json.data],
        }));
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId ? { ...p, commentCount: p.commentCount + 1 } : p
          )
        );
        setCommentDraft("");
      }
    } finally {
      setSendingComment(false);
    }
  };

  const handleReport = async (postId: string) => {
    if (!isAuthenticated) {
      router.push(`/auth?redirect=${encodeURIComponent("/feed")}`);
      return;
    }
    const res = await fetch("/api/v1/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetType: "POST",
        targetId: postId,
        reason: "Flagged for moderator review",
      }),
    });
    if (res.ok) {
      setReportNotice("Report submitted to the moderation queue.");
      setTimeout(() => setReportNotice(null), 3500);
    }
  };

  return (
    <div className="space-y-5">
      {/* Page Header + Composer Trigger */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
            Build Feed
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Ship logs, technical discussions, resources, and community updates.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            if (!isAuthenticated) {
              router.push(`/auth?redirect=${encodeURIComponent("/feed")}`);
              return;
            }
            setComposerOpen((p) => !p);
          }}
        >
          {composerOpen ? "Close" : "New post"}
        </Button>
      </div>

      {reportNotice && (
        <div className="rounded-xl border border-border bg-card px-4 py-2.5 text-xs text-muted-foreground">
          {reportNotice}
        </div>
      )}

      {/* Composer Card */}
      {composerOpen && (
        <form
          onSubmit={handlePublish}
          className="rounded-2xl border border-border bg-card p-5 space-y-3"
        >
          {composerError && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {composerError}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <select
              value={postType}
              onChange={(e) => setPostType(e.target.value as any)}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="DISCUSSION">Discussion</option>
              <option value="SHOWCASE">Project Showcase</option>
              <option value="RESOURCE">Learning Resource</option>
              <option value="ANNOUNCEMENT">Announcement</option>
            </select>

            <select
              value={communityId}
              onChange={(e) => setCommunityId(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">Global Feed (No specific room)</option>
              {communities.map((c) => (
                <option key={c.id} value={c.id}>
                  c/{c.slug} — {c.name}
                </option>
              ))}
            </select>
          </div>

          <Input
            required
            placeholder="Title — what did you ship, learn, or want feedback on?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <Textarea
            required
            rows={4}
            placeholder="Share context, architecture trade-offs, or links…"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />

          {showCode && (
            <Textarea
              rows={4}
              placeholder="Optional code snippet…"
              className="mono text-xs"
              value={codeSnippet}
              onChange={(e) => setCodeSnippet(e.target.value)}
            />
          )}

          <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between pt-1">
            <div className="flex items-center gap-2 flex-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowCode((p) => !p)}
              >
                <Code2 className="size-3.5" />
                {showCode ? "Remove code" : "Add code"}
              </Button>
              <Input
                placeholder="Tags (comma-separated, e.g. NextJS, Postgres)"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                className="h-8 text-xs max-w-xs"
              />
            </div>
            <Button type="submit" disabled={publishing}>
              {publishing && <Loader2 className="size-4 animate-spin" />}
              Publish
            </Button>
          </div>
        </form>
      )}

      {/* Filter & Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {["ALL", "DISCUSSION", "SHOWCASE", "QUESTION", "RESOURCE"].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer",
                typeFilter === t
                  ? "bg-foreground text-background"
                  : "bg-secondary text-secondary-foreground hover:bg-accent"
              )}
            >
              {t === "ALL" ? "All" : t.charAt(0) + t.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 rounded-full bg-muted p-1 text-xs">
          <button
            type="button"
            onClick={() => setSortMode("latest")}
            className={cn(
              "px-3 py-1 rounded-full font-semibold transition-colors cursor-pointer",
              sortMode === "latest"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Latest
          </button>
          <button
            type="button"
            onClick={() => setSortMode("top")}
            className={cn(
              "px-3 py-1 rounded-full font-semibold transition-colors cursor-pointer",
              sortMode === "top"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Top
          </button>
        </div>
      </div>

      {/* Posts List */}
      <div className="space-y-3">
        {visiblePosts.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
            No posts in this view yet. Be the first to share something.
          </div>
        ) : (
          visiblePosts.map((post) => (
            <article
              key={post.id}
              data-slot="card"
              className="rounded-2xl border border-border bg-card text-card-foreground p-5 space-y-3 hover-lift"
            >
              {/* Meta Header */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar className="size-8">
                    <AvatarImage src={post.author.image || undefined} />
                    <AvatarFallback className="text-xs font-semibold bg-primary/15 text-primary">
                      {post.author.name[0]?.toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <Link
                        href={
                          post.author.profile?.username
                            ? `/u/${post.author.profile.username}`
                            : "#"
                        }
                        className="font-semibold text-foreground hover:underline truncate"
                      >
                        {post.author.name}
                      </Link>
                      {post.author.profile?.username && (
                        <span className="text-muted-foreground mono truncate">
                          @{post.author.profile.username}
                        </span>
                      )}
                      {post.community && (
                        <Link
                          href={`/communities/${post.community.slug}`}
                          className="mono text-primary hover:underline truncate"
                        >
                          c/{post.community.slug}
                        </Link>
                      )}
                    </div>
                    <div className="text-[11px] text-muted-foreground mono">
                      {new Date(post.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                      {post.author.profile?.headline
                        ? ` · ${post.author.profile.headline}`
                        : ""}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {post.isPinned && (
                    <Badge variant="default" className="text-[10px]">
                      <Pin className="size-2.5" />
                      Pinned
                    </Badge>
                  )}
                  <Badge variant="secondary" className="text-[10px]">
                    {post.type}
                  </Badge>
                </div>
              </div>

              {/* Body */}
              <div>
                {post.question ? (
                  <Link
                    href={`/questions/${post.question.id}`}
                    className="block group"
                  >
                    <h2 className="text-lg font-semibold group-hover:text-primary transition-colors">
                      {post.title}
                    </h2>
                  </Link>
                ) : (
                  <h2 className="text-lg font-semibold">{post.title}</h2>
                )}
                <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                  {post.content}
                </p>
              </div>

              {post.codeSnippet && (
                <pre className="rounded-xl bg-muted/70 border border-border p-3.5 text-xs overflow-x-auto mono">
                  <code>{post.codeSnippet}</code>
                </pre>
              )}

              {post.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground text-[11px] font-medium mono"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-between pt-2 border-t border-border/60">
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant={post.userVote === 1 ? "default" : "ghost"}
                    size="sm"
                    onClick={() => handleVote(post.id)}
                    className="h-8 px-3 mono text-xs"
                  >
                    <ArrowUp className="size-3.5" />
                    {post.score}
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleComments(post.id)}
                    className="h-8 px-3 mono text-xs text-muted-foreground"
                  >
                    <MessageSquare className="size-3.5" />
                    {post.commentCount}
                  </Button>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Bookmark"
                    onClick={() => handleBookmark(post.id)}
                    className={cn(
                      "size-8",
                      post.isBookmarked ? "text-primary" : "text-muted-foreground"
                    )}
                  >
                    <Bookmark
                      className={cn(
                        "size-4",
                        post.isBookmarked && "fill-current"
                      )}
                    />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Report post"
                    onClick={() => handleReport(post.id)}
                    className="size-8 text-muted-foreground"
                  >
                    <Flag className="size-3.5" />
                  </Button>
                </div>
              </div>

              {/* Inline Comments Thread */}
              {openCommentsPostId === post.id && (
                <div className="pt-3 border-t border-border space-y-3">
                  <div className="space-y-2">
                    {(commentsByPost[post.id] || []).length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No replies yet. Start the discussion below.
                      </p>
                    ) : (
                      (commentsByPost[post.id] || []).map((c) => (
                        <div
                          key={c.id}
                          className="rounded-xl bg-muted/50 px-3.5 py-2.5 text-sm space-y-1"
                        >
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-semibold">
                              {c.author?.name || "Member"}
                            </span>
                            {c.author?.profile?.username && (
                              <span className="text-muted-foreground mono">
                                @{c.author.profile.username}
                              </span>
                            )}
                          </div>
                          <p className="text-muted-foreground">{c.content}</p>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Input
                      placeholder="Write a reply…"
                      value={commentDraft}
                      onChange={(e) => setCommentDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          submitComment(post.id);
                        }
                      }}
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={sendingComment || !commentDraft.trim()}
                      onClick={() => submitComment(post.id)}
                      className="h-9 px-4"
                    >
                      <Send className="size-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </article>
          ))
        )}
      </div>
    </div>
  );
}

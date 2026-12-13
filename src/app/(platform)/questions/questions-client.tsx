"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  CheckCircle2,
  MessageCircle,
  ArrowUp,
  X,
  Loader2,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Badge } from "@/shared/ui/badge";
import { cn } from "@/shared/lib/utils";

export interface QuestionListItem {
  id: string;
  postId: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: string;
  acceptedAnswerId: string | null;
  answerCount: number;
  score: number;
  author: {
    id: string;
    name: string;
    profile: { username: string } | null;
  };
  community: { name: string; slug: string } | null;
}

export function QuestionsClient({
  initialQuestions,
  isAuthenticated,
}: {
  initialQuestions: QuestionListItem[];
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [questions, setQuestions] = useState(initialQuestions);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "unanswered" | "solved">("all");
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [codeSnippet, setCodeSnippet] = useState("");
  const [tagsRaw, setTagsRaw] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = questions.filter((q) => {
    const matchesFilter =
      filter === "all" ||
      (filter === "unanswered" && q.answerCount === 0) ||
      (filter === "solved" && Boolean(q.acceptedAnswerId));
    const s = query.trim().toLowerCase();
    const matchesQuery =
      !s ||
      q.title.toLowerCase().includes(s) ||
      q.content.toLowerCase().includes(s) ||
      q.tags.some((t) => t.toLowerCase().includes(s));
    return matchesFilter && matchesQuery;
  });

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const tags = tagsRaw
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await fetch("/api/v1/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content,
          codeSnippet: codeSnippet.trim() || null,
          tags: tags.length ? tags : ["Engineering"],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error?.message || "Could not submit question.");
        setSubmitting(false);
        return;
      }

      setModalOpen(false);
      router.push(`/questions/${json.data.id}`);
      router.refresh();
    } catch {
      setError("Network error while creating question.");
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
            Technical Q&amp;A
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Searchable engineering problems, reproducible snippets, and
            accepted answers.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            if (!isAuthenticated) {
              router.push(`/auth?redirect=${encodeURIComponent("/questions")}`);
              return;
            }
            setModalOpen(true);
          }}
        >
          <Plus className="size-4" />
          <span className="hidden sm:inline">Ask question</span>
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by error, framework, or tag…"
            className="pl-9 bg-muted/40"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {(["all", "unanswered", "solved"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors cursor-pointer",
                filter === tab
                  ? "bg-foreground text-background"
                  : "bg-secondary text-secondary-foreground hover:bg-accent"
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
            No questions found matching your filter.
          </div>
        ) : (
          filtered.map((q) => (
            <Link key={q.id} href={`/questions/${q.id}`} className="block group">
              <div
                data-slot="card"
                className="rounded-2xl border border-border bg-card p-5 hover-lift flex gap-4"
              >
                {/* Metrics Column */}
                <div className="flex flex-col items-center justify-center gap-2 shrink-0 w-14 text-xs mono">
                  <div className="flex flex-col items-center text-muted-foreground">
                    <ArrowUp className="size-4" />
                    <span className="font-semibold text-foreground">{q.score}</span>
                  </div>
                  <div
                    className={cn(
                      "w-full py-1 rounded-lg flex flex-col items-center",
                      q.acceptedAnswerId
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    <MessageCircle className="size-3.5" />
                    <span className="font-semibold">{q.answerCount}</span>
                  </div>
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1 space-y-2">
                  <h2 className="text-lg font-semibold group-hover:text-primary transition-colors">
                    {q.title}
                  </h2>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {q.content}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap gap-1.5">
                      {q.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="mono text-[10px]">
                          #{tag}
                        </Badge>
                      ))}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground mono">
                      {q.acceptedAnswerId && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="size-3.5" />
                          Accepted
                        </span>
                      )}
                      <span>
                        @{q.author.profile?.username || q.author.name}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>

      {/* Ask Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-border bg-card p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Ask a technical question</h2>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setModalOpen(false)}
              >
                <X className="size-4" />
              </Button>
            </div>
            {error && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </div>
            )}
            <form onSubmit={handleAsk} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Title</label>
                <Input
                  required
                  minLength={8}
                  placeholder="Be specific — what problem are you solving?"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Problem details</label>
                <Textarea
                  required
                  minLength={15}
                  rows={4}
                  placeholder="Describe context, what you tried, and expected vs actual behavior…"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">
                  Code or error snippet (optional)
                </label>
                <Textarea
                  rows={3}
                  className="mono text-xs"
                  placeholder="Paste minimal reproducible code…"
                  value={codeSnippet}
                  onChange={(e) => setCodeSnippet(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">
                  Tags (comma-separated)
                </label>
                <Input
                  required
                  placeholder="PostgreSQL, Prisma, NextJS"
                  value={tagsRaw}
                  onChange={(e) => setTagsRaw(e.target.value)}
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
                <Button type="submit" disabled={submitting}>
                  {submitting && <Loader2 className="size-4 animate-spin" />}
                  Publish question
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

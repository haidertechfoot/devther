"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { Badge } from "@/shared/ui/badge";
import { cn } from "@/shared/lib/utils";

export interface QuestionDetailData {
  id: string;
  authorId: string;
  title: string;
  content: string;
  codeSnippet: string | null;
  expectedBehavior: string | null;
  actualBehavior: string | null;
  tags: string[];
  createdAt: string;
  acceptedAnswerId: string | null;
  authorName: string;
  authorUsername: string | null;
  answers: Array<{
    id: string;
    content: string;
    isAccepted: boolean;
    createdAt: string;
    author: {
      id: string;
      name: string;
      profile: { username: string; headline: string | null } | null;
    };
  }>;
}

export function QuestionDetailClient({
  question,
  currentUserId,
}: {
  question: QuestionDetailData;
  currentUserId: string | null;
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState(question.answers);
  const [acceptedId, setAcceptedId] = useState(question.acceptedAnswerId);
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isOwner = currentUserId === question.authorId;

  const submitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId) {
      router.push(`/auth?redirect=${encodeURIComponent(`/questions/${question.id}`)}`);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/questions/${question.id}/answers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: draft }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error?.message || "Failed to post answer.");
        setSubmitting(false);
        return;
      }
      setAnswers((prev) => [...prev, json.data]);
      setDraft("");
    } catch {
      setError("Network error while submitting answer.");
    } finally {
      setSubmitting(false);
    }
  };

  const acceptAnswer = async (answerId: string) => {
    const res = await fetch(`/api/v1/questions/${question.id}/accept`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answerId }),
    });
    if (res.ok) {
      setAcceptedId(answerId);
      setAnswers((prev) =>
        prev.map((a) => ({ ...a, isAccepted: a.id === answerId }))
      );
    }
  };

  return (
    <div className="space-y-6">
      <Link
        href="/questions"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        Back to Q&amp;A
      </Link>

      {/* Question Card */}
      <article className="rounded-2xl border border-border bg-card p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mono">
          <span>
            Asked by @{question.authorUsername || question.authorName}
          </span>
          <span>·</span>
          <span>
            {new Date(question.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
          {acceptedId && (
            <Badge variant="success">
              <CheckCircle2 className="size-3" />
              Solved
            </Badge>
          )}
        </div>

        <h1 className="text-2xl sm:text-3xl font-semibold">{question.title}</h1>

        <p className="text-sm leading-relaxed text-foreground/90 whitespace-pre-line">
          {question.content}
        </p>

        {question.codeSnippet && (
          <pre className="rounded-xl bg-muted/70 border border-border p-4 text-xs overflow-x-auto mono">
            <code>{question.codeSnippet}</code>
          </pre>
        )}

        {(question.expectedBehavior || question.actualBehavior) && (
          <div className="grid sm:grid-cols-2 gap-3 pt-2">
            {question.expectedBehavior && (
              <div className="rounded-xl border border-border bg-muted/30 p-3 text-xs space-y-1">
                <div className="font-semibold text-foreground mono">
                  Expected behavior
                </div>
                <p className="text-muted-foreground">
                  {question.expectedBehavior}
                </p>
              </div>
            )}
            {question.actualBehavior && (
              <div className="rounded-xl border border-border bg-muted/30 p-3 text-xs space-y-1">
                <div className="font-semibold text-foreground mono">
                  Actual behavior
                </div>
                <p className="text-muted-foreground">
                  {question.actualBehavior}
                </p>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-1.5 pt-1">
          {question.tags.map((t) => (
            <Badge key={t} variant="secondary" className="mono text-[10px]">
              #{t}
            </Badge>
          ))}
        </div>
      </article>

      {/* Answers */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold">
          {answers.length} {answers.length === 1 ? "Answer" : "Answers"}
        </h2>

        {answers.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
            No answers yet. Share a solution below.
          </div>
        ) : (
          answers.map((ans) => {
            const accepted = ans.isAccepted || ans.id === acceptedId;
            return (
              <div
                key={ans.id}
                className={cn(
                  "rounded-2xl border p-5 space-y-3 bg-card",
                  accepted
                    ? "border-emerald-500/50 bg-emerald-500/[0.03]"
                    : "border-border"
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs mono text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      {ans.author.name}
                    </span>
                    {ans.author.profile?.username && (
                      <> · @{ans.author.profile.username}</>
                    )}
                    {" · "}
                    {new Date(ans.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </div>

                  {accepted ? (
                    <Badge variant="success">
                      <CheckCircle2 className="size-3" />
                      Accepted answer
                    </Badge>
                  ) : (
                    isOwner && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => acceptAnswer(ans.id)}
                      >
                        Accept answer
                      </Button>
                    )
                  )}
                </div>

                <p className="text-sm leading-relaxed whitespace-pre-line">
                  {ans.content}
                </p>
              </div>
            );
          })
        )}
      </div>

      {/* Answer Form */}
      <form
        onSubmit={submitAnswer}
        className="rounded-2xl border border-border bg-card p-5 space-y-3"
      >
        <h3 className="text-base font-semibold">Your answer</h3>
        {error && (
          <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </div>
        )}
        <Textarea
          required
          minLength={10}
          rows={4}
          placeholder="Explain the root cause and share a clear solution…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <div className="flex justify-end">
          <Button type="submit" disabled={submitting}>
            {submitting && <Loader2 className="size-4 animate-spin" />}
            {currentUserId ? "Post answer" : "Sign in to answer"}
          </Button>
        </div>
      </form>
    </div>
  );
}

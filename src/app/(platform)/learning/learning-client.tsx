"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Clock, ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";

export interface RoadmapModule {
  id: string;
  title: string;
  duration: string;
  summary: string;
}

export interface LearningPathItem {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  category: string;
  difficulty: string;
  hours: number;
  modules: RoadmapModule[];
  enrollmentCount: number;
  enrollment: {
    progress: number;
    completedModules: string[];
    status: string;
  } | null;
}

export function LearningClient({
  initialPaths,
  isAuthenticated,
}: {
  initialPaths: LearningPathItem[];
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [paths, setPaths] = useState(initialPaths);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const handleToggleModule = async (pathId: string, moduleId: string) => {
    if (!isAuthenticated) {
      router.push(`/auth?redirect=${encodeURIComponent("/learning")}`);
      return;
    }
    setBusyKey(`${pathId}:${moduleId}`);
    try {
      const res = await fetch("/api/v1/learning", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pathId, moduleId }),
      });
      if (res.ok) {
        const json = await res.json();
        setPaths((prev) =>
          prev.map((p) =>
            p.id === pathId
              ? {
                  ...p,
                  enrollment: {
                    progress: json.data.progress,
                    completedModules: json.data.completedModules,
                    status: json.data.status,
                  },
                }
              : p
          )
        );
      }
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
          Learning Roadmaps
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Structured learning journeys from campus fundamentals to production
          engineering. Completion tracks your personal progress and is not an
          accredited degree.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {paths.map((path) => {
          const progress = path.enrollment?.progress ?? 0;
          const completed = path.enrollment?.completedModules ?? [];

          return (
            <div
              key={path.id}
              data-slot="card"
              className="rounded-2xl border border-border bg-card p-5 flex flex-col gap-4 hover-lift"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{path.category}</Badge>
                    <span className="text-xs mono text-muted-foreground">
                      {path.difficulty}
                    </span>
                  </div>
                  <Link
                    href={`/learning/${path.slug}`}
                    className="text-lg font-semibold hover:underline block pt-1"
                  >
                    {path.title}
                  </Link>
                </div>
                <div className="text-xs mono text-muted-foreground flex items-center gap-1 shrink-0">
                  <Clock className="size-3.5" />
                  {path.hours}h
                </div>
              </div>

              {path.description && (
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {path.description}
                </p>
              )}

              {/* Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs mono">
                  <span className="text-muted-foreground">
                    {completed.length}/{path.modules.length} modules
                  </span>
                  <span className="font-semibold">{progress}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {/* Quick Module Checklist */}
              <div className="space-y-1.5 pt-1">
                {path.modules.slice(0, 3).map((mod) => {
                  const done = completed.includes(mod.id);
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      disabled={busyKey === `${path.id}:${mod.id}`}
                      onClick={() => handleToggleModule(path.id, mod.id)}
                      className="w-full flex items-center justify-between gap-2 rounded-xl border border-border/70 px-3 py-2 text-left text-xs hover:bg-accent/60 transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {done ? (
                          <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        ) : (
                          <Circle className="size-4 text-muted-foreground shrink-0" />
                        )}
                        <span className="truncate font-medium">{mod.title}</span>
                      </span>
                      <span className="mono text-muted-foreground shrink-0">
                        {mod.duration}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-auto pt-2 flex items-center justify-between">
                <span className="text-xs text-muted-foreground mono flex items-center gap-1">
                  <BookOpen className="size-3.5" />
                  {path.enrollmentCount} learners
                </span>
                <Link
                  href={`/learning/${path.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  Open full roadmap <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

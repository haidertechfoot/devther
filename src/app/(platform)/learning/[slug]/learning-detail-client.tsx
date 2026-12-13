"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, Clock } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import type { RoadmapModule } from "../learning-client";

export function LearningDetailClient({
  path,
  initialCompleted,
  initialProgress,
  isAuthenticated,
}: {
  path: {
    id: string;
    slug: string;
    title: string;
    description: string | null;
    category: string;
    difficulty: string;
    hours: number;
    modules: RoadmapModule[];
  };
  initialCompleted: string[];
  initialProgress: number;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [completed, setCompleted] = useState(initialCompleted);
  const [progress, setProgress] = useState(initialProgress);
  const [busyId, setBusyId] = useState<string | null>(null);

  const toggleModule = async (moduleId: string) => {
    if (!isAuthenticated) {
      router.push(`/auth?redirect=${encodeURIComponent(`/learning/${path.slug}`)}`);
      return;
    }
    setBusyId(moduleId);
    try {
      const res = await fetch("/api/v1/learning", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pathId: path.id, moduleId }),
      });
      if (res.ok) {
        const json = await res.json();
        setCompleted(json.data.completedModules);
        setProgress(json.data.progress);
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="secondary">{path.category}</Badge>
          <Badge variant="outline">{path.difficulty}</Badge>
          <span className="mono text-muted-foreground inline-flex items-center gap-1">
            <Clock className="size-3.5" />
            {path.hours} hours
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold">{path.title}</h1>
        {path.description && (
          <p className="text-sm text-muted-foreground leading-relaxed">
            {path.description}
          </p>
        )}

        <div className="space-y-1.5 pt-2">
          <div className="flex justify-between text-xs mono">
            <span className="text-muted-foreground">
              {completed.length} of {path.modules.length} modules completed
            </span>
            <span className="font-semibold text-primary">{progress}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Modules</h2>
        {path.modules.map((mod, idx) => {
          const isDone = completed.includes(mod.id);
          return (
            <button
              key={mod.id}
              type="button"
              disabled={busyId === mod.id}
              onClick={() => toggleModule(mod.id)}
              className="w-full rounded-2xl border border-border bg-card p-5 text-left hover-lift flex items-start gap-4 cursor-pointer"
            >
              <div className="mt-0.5 shrink-0">
                {isDone ? (
                  <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Circle className="size-5 text-muted-foreground" />
                )}
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold text-base">
                    <span className="mono text-muted-foreground mr-2">
                      0{idx + 1}
                    </span>
                    {mod.title}
                  </div>
                  <span className="mono text-xs text-muted-foreground shrink-0">
                    {mod.duration}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{mod.summary}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

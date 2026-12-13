"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Users, Github, Globe, X, Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Badge } from "@/shared/ui/badge";

export interface ProjectCardItem {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  goals: string | null;
  stack: string[];
  roles: string[];
  status: string;
  repoLink: string | null;
  demoLink: string | null;
  members: Array<{
    role: string;
    user: { id: string; name: string; profile: { username: string } | null };
  }>;
}

export function ProjectsClient({
  initialProjects,
  isAuthenticated,
}: {
  initialProjects: ProjectCardItem[];
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [projects, setProjects] = useState(initialProjects);
  const [createOpen, setCreateOpen] = useState(false);
  const [joinProject, setJoinProject] = useState<ProjectCardItem | null>(null);
  const [joinedIds, setJoinedIds] = useState<string[]>([]);

  // Create form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [stackRaw, setStackRaw] = useState("");
  const [rolesRaw, setRolesRaw] = useState("");
  const [repoLink, setRepoLink] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Join form
  const [joinRole, setJoinRole] = useState("");
  const [joinMsg, setJoinMsg] = useState("");
  const [joining, setJoining] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          stack: stackRaw.split(",").map((s) => s.trim()).filter(Boolean),
          roles: rolesRaw.split(",").map((s) => s.trim()).filter(Boolean),
          repoLink: repoLink.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error?.message || "Failed to create project.");
        setSubmitting(false);
        return;
      }
      setProjects((prev) => [json.data, ...prev]);
      setCreateOpen(false);
      setTitle("");
      setDescription("");
      setStackRaw("");
      setRolesRaw("");
      setRepoLink("");
    } catch {
      setError("Network error while creating project.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinProject) return;
    setJoining(true);
    try {
      const res = await fetch("/api/v1/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "apply",
          projectId: joinProject.id,
          role: joinRole || joinProject.roles[0] || "Contributor",
          message: joinMsg,
        }),
      });
      if (res.ok) {
        setJoinedIds((prev) => [...prev, joinProject.id]);
        setJoinProject(null);
        setJoinRole("");
        setJoinMsg("");
      }
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
            Projects
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Collaborative software builds, open-source tools, and portfolio
            teams.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            if (!isAuthenticated) {
              router.push(`/auth?redirect=${encodeURIComponent("/projects")}`);
              return;
            }
            setCreateOpen(true);
          }}
        >
          <Plus className="size-4" />
          <span className="hidden sm:inline">New project</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {projects.map((p) => {
          const requested = joinedIds.includes(p.id);
          return (
            <div
              key={p.id}
              data-slot="card"
              className="rounded-2xl border border-border bg-card p-5 flex flex-col gap-3 hover-lift"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Badge
                    variant={
                      p.status === "SHIPPED"
                        ? "success"
                        : p.status === "RECRUITING"
                        ? "default"
                        : "secondary"
                    }
                    className="mb-2"
                  >
                    {p.status}
                  </Badge>
                  <h2 className="text-lg font-semibold leading-snug">
                    {p.title}
                  </h2>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {p.repoLink && (
                    <a
                      href={p.repoLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="GitHub repository"
                      className="size-8 rounded-full grid place-items-center hover:bg-accent text-muted-foreground hover:text-foreground"
                    >
                      <Github className="size-4" />
                    </a>
                  )}
                  {p.demoLink && (
                    <a
                      href={p.demoLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Live demo"
                      className="size-8 rounded-full grid place-items-center hover:bg-accent text-muted-foreground hover:text-foreground"
                    >
                      <Globe className="size-4" />
                    </a>
                  )}
                </div>
              </div>

              {p.description && (
                <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">
                  {p.description}
                </p>
              )}

              <div className="flex flex-wrap gap-1.5">
                {p.stack.map((s) => (
                  <Badge key={s} variant="secondary" className="mono text-[10px]">
                    {s}
                  </Badge>
                ))}
              </div>

              {p.roles.length > 0 && (
                <div className="text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">Looking for:</span>{" "}
                  {p.roles.join(", ")}
                </div>
              )}

              <div className="mt-auto pt-3 border-t border-border/60 flex items-center justify-between">
                <span className="text-xs text-muted-foreground mono inline-flex items-center gap-1.5">
                  <Users className="size-3.5" />
                  {p.members.length} {p.members.length === 1 ? "member" : "members"}
                </span>

                {requested ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-3.5" />
                    Request sent
                  </span>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      if (!isAuthenticated) {
                        router.push(`/auth?redirect=${encodeURIComponent("/projects")}`);
                        return;
                      }
                      setJoinProject(p);
                      setJoinRole(p.roles[0] || "Contributor");
                    }}
                  >
                    Request to join
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Create Project Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setCreateOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-card p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Launch a project</h2>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setCreateOpen(false)}
              >
                <X className="size-4" />
              </Button>
            </div>
            {error && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </div>
            )}
            <form onSubmit={handleCreate} className="space-y-3">
              <Input
                required
                placeholder="Project name"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <Textarea
                required
                minLength={15}
                rows={3}
                placeholder="What are you building and why does it matter?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <Input
                required
                placeholder="Tech stack (comma-separated: Next.js, Postgres, Rust)"
                value={stackRaw}
                onChange={(e) => setStackRaw(e.target.value)}
              />
              <Input
                placeholder="Open roles (comma-separated: Backend Dev, UI Designer)"
                value={rolesRaw}
                onChange={(e) => setRolesRaw(e.target.value)}
              />
              <Input
                type="url"
                placeholder="GitHub repository URL (optional)"
                value={repoLink}
                onChange={(e) => setRepoLink(e.target.value)}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting && <Loader2 className="size-4 animate-spin" />}
                  Publish project
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join Project Modal */}
      {joinProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setJoinProject(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-card p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Join {joinProject.title}</h2>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setJoinProject(null)}
              >
                <X className="size-4" />
              </Button>
            </div>
            <form onSubmit={handleJoin} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Role you want to contribute as</label>
                <Input
                  required
                  value={joinRole}
                  onChange={(e) => setJoinRole(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Short note to project owner</label>
                <Textarea
                  required
                  minLength={10}
                  rows={3}
                  placeholder="Share relevant experience or links to past work…"
                  value={joinMsg}
                  onChange={(e) => setJoinMsg(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setJoinProject(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={joining}>
                  {joining && <Loader2 className="size-4 animate-spin" />}
                  Send request
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

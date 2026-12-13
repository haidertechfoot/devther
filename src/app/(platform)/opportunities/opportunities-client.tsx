"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Search,
  MapPin,
  Bookmark,
  ShieldCheck,
  ArrowUpRight,
  Plus,
  X,
  Loader2,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Badge } from "@/shared/ui/badge";
import { cn } from "@/shared/lib/utils";

export interface JobCardItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  type: string;
  seniority: string;
  workMode: string;
  location: string;
  salaryRange: string | null;
  skills: string[];
  createdAt: string;
  organization: {
    id: string;
    name: string;
    slug: string;
    verified: boolean;
  };
  isSaved: boolean;
  userApplication: { id: string; status: string } | null;
}

const JOB_TYPES = ["ALL", "INTERNSHIP", "FULL_TIME", "GRADUATE", "CONTRACT"];
const WORK_MODES = ["ALL", "REMOTE", "HYBRID", "ONSITE"];

export function OpportunitiesClient({
  initialJobs,
  isAuthenticated,
}: {
  initialJobs: JobCardItem[];
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [jobs, setJobs] = useState(initialJobs);
  const [query, setQuery] = useState("");
  const [jobType, setJobType] = useState("ALL");
  const [workMode, setWorkMode] = useState("ALL");

  // Post job modal
  const [modalOpen, setModalOpen] = useState(false);
  const [orgName, setOrgName] = useState("");
  const [title, setTitle] = useState("");
  const [type, setType] = useState<"INTERNSHIP" | "FULL_TIME" | "GRADUATE" | "CONTRACT">("INTERNSHIP");
  const [mode, setMode] = useState<"REMOTE" | "HYBRID" | "ONSITE">("REMOTE");
  const [location, setLocation] = useState("Remote");
  const [salaryRange, setSalaryRange] = useState("");
  const [skillsRaw, setSkillsRaw] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = jobs.filter((j) => {
    const matchesType = jobType === "ALL" || j.type === jobType;
    const matchesMode = workMode === "ALL" || j.workMode === workMode;
    const q = query.trim().toLowerCase();
    const matchesQ =
      !q ||
      j.title.toLowerCase().includes(q) ||
      j.organization.name.toLowerCase().includes(q) ||
      j.location.toLowerCase().includes(q) ||
      j.skills.some((s) => s.toLowerCase().includes(q));
    return matchesType && matchesMode && matchesQ;
  });

  const handleSave = async (e: React.MouseEvent, slug: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      router.push(`/auth?redirect=${encodeURIComponent("/opportunities")}`);
      return;
    }
    const res = await fetch(`/api/v1/jobs/${slug}/save`, { method: "POST" });
    if (res.ok) {
      const json = await res.json();
      setJobs((prev) =>
        prev.map((j) => (j.slug === slug ? { ...j, isSaved: json.data.isSaved } : j))
      );
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const skills = skillsRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch("/api/v1/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationName: orgName,
          title,
          type,
          workMode: mode,
          location,
          salaryRange: salaryRange.trim() || null,
          skills,
          description,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error?.message || "Could not post role.");
        setSubmitting(false);
        return;
      }
      const created: JobCardItem = {
        ...json.data,
        isSaved: false,
        userApplication: null,
      };
      setJobs((prev) => [created, ...prev]);
      setModalOpen(false);
      setTitle("");
      setDescription("");
    } catch {
      setError("Network error while posting role.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
            Opportunities
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Verified internships, graduate roles, and engineering positions.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            if (!isAuthenticated) {
              router.push(`/auth?redirect=${encodeURIComponent("/opportunities")}`);
              return;
            }
            setModalOpen(true);
          }}
        >
          <Plus className="size-4" />
          <span className="hidden sm:inline">Post a role</span>
        </Button>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="relative max-w-md">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search roles, companies, skills, or cities…"
            className="pl-9 bg-muted/40"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {JOB_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setJobType(t)}
                className={cn(
                  "px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer",
                  jobType === t
                    ? "bg-foreground text-background"
                    : "bg-secondary text-secondary-foreground hover:bg-accent"
                )}
              >
                {t === "ALL" ? "All types" : t.replace("_", " ")}
              </button>
            ))}
          </div>

          <span className="text-border hidden sm:inline">|</span>

          <div className="flex flex-wrap items-center gap-1.5">
            {WORK_MODES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setWorkMode(m)}
                className={cn(
                  "px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer",
                  workMode === m
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                )}
              >
                {m === "ALL" ? "Any location" : m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Jobs Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          No open opportunities match those filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((job) => (
            <Link
              key={job.id}
              href={`/opportunities/${job.slug}`}
              className="group block"
            >
              <div
                data-slot="card"
                className="rounded-2xl border border-border bg-card p-5 h-full flex flex-col gap-3 hover-lift hover:bg-surface-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="size-10 rounded-xl bg-primary/15 text-primary grid place-items-center font-bold shrink-0">
                    {job.organization.name[0]}
                  </div>
                  <div className="flex items-center gap-1">
                    {job.userApplication && (
                      <Badge variant="success" className="text-[10px]">
                        Applied
                      </Badge>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Save job"
                      onClick={(e) => handleSave(e, job.slug)}
                      className={cn(
                        "size-8",
                        job.isSaved ? "text-primary" : "text-muted-foreground"
                      )}
                    >
                      <Bookmark
                        className={cn("size-4", job.isSaved && "fill-current")}
                      />
                    </Button>
                  </div>
                </div>

                <div>
                  <h2 className="text-base font-semibold group-hover:underline underline-offset-4 leading-snug">
                    {job.title}
                  </h2>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
                    <span className="font-medium text-foreground">
                      {job.organization.name}
                    </span>
                    {job.organization.verified && (
                      <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px] mono">
                  <Badge variant="secondary">{job.type.replace("_", " ")}</Badge>
                  <Badge variant="outline">
                    <MapPin className="size-3" />
                    {job.location}
                  </Badge>
                  {job.salaryRange && (
                    <Badge variant="success">{job.salaryRange}</Badge>
                  )}
                </div>

                {job.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {job.skills.slice(0, 4).map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded bg-muted text-[10px] mono text-muted-foreground"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-auto pt-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="mono">
                    {new Date(job.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-primary">
                    View details <ArrowUpRight className="size-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Post Role Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-border bg-card p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Publish an opportunity</h2>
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
            <form onSubmit={handleCreateJob} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Organization / Company</label>
                <Input
                  required
                  placeholder="Acme Labs"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Role title</label>
                <Input
                  required
                  placeholder="Software Engineering Intern"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Employment type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as any)}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="INTERNSHIP">Internship</option>
                    <option value="FULL_TIME">Full-time</option>
                    <option value="GRADUATE">Graduate</option>
                    <option value="CONTRACT">Contract</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Work mode</label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as any)}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="REMOTE">Remote</option>
                    <option value="HYBRID">Hybrid</option>
                    <option value="ONSITE">On-site</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Location</label>
                  <Input
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Salary range (optional)</label>
                  <Input
                    placeholder="$4k – $6k / mo"
                    value={salaryRange}
                    onChange={(e) => setSalaryRange(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Skills (comma-separated)</label>
                <Input
                  placeholder="TypeScript, Next.js, PostgreSQL"
                  value={skillsRaw}
                  onChange={(e) => setSkillsRaw(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Description</label>
                <Textarea
                  required
                  minLength={20}
                  rows={4}
                  placeholder="Describe the role, responsibilities, and what candidates will build…"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting && <Loader2 className="size-4 animate-spin" />}
                  Publish listing
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

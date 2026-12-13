"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ShieldCheck,
  MapPin,
  CheckCircle2,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Badge } from "@/shared/ui/badge";

export function JobDetailClient({
  job,
  initialApplication,
  isAuthenticated,
}: {
  job: {
    id: string;
    slug: string;
    title: string;
    description: string;
    responsibilities: string[];
    requirements: string[];
    type: string;
    seniority: string;
    workMode: string;
    location: string;
    salaryRange: string | null;
    skills: string[];
    externalUrl: string | null;
    organization: { name: string; website: string | null; bio: string | null; verified: boolean };
  };
  initialApplication: { id: string; status: string; createdAt: string } | null;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [application, setApplication] = useState(initialApplication);
  const [coverNote, setCoverNote] = useState("");
  const [cvUrl, setCvUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      router.push(`/auth?redirect=${encodeURIComponent(`/opportunities/${job.slug}`)}`);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/jobs/${job.slug}/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coverNote,
          cvUrl: cvUrl.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error?.message || "Could not submit application.");
        setSubmitting(false);
        return;
      }
      setApplication({
        id: json.data.id,
        status: json.data.status,
        createdAt: json.data.createdAt,
      });
    } catch {
      setError("Network error while applying.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        href="/opportunities"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        All opportunities
      </Link>

      <div className="grid lg:grid-cols-[1fr_340px] gap-6 items-start">
        {/* Left Details */}
        <div className="rounded-2xl border border-border bg-card p-6 space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">
                {job.organization.name}
              </span>
              {job.organization.verified && (
                <Badge variant="success">
                  <ShieldCheck className="size-3" />
                  Verified employer
                </Badge>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold">{job.title}</h1>
            <div className="flex flex-wrap gap-2 pt-1 mono text-xs">
              <Badge variant="secondary">{job.type.replace("_", " ")}</Badge>
              <Badge variant="outline">{job.workMode}</Badge>
              <Badge variant="outline">
                <MapPin className="size-3" />
                {job.location}
              </Badge>
              {job.salaryRange && <Badge variant="success">{job.salaryRange}</Badge>}
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-border">
            <h2 className="text-base font-semibold">About the role</h2>
            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
              {job.description}
            </p>
          </div>

          {job.responsibilities.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-base font-semibold">Responsibilities</h2>
              <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                {job.responsibilities.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          {job.requirements.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-base font-semibold">Requirements</h2>
              <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                {job.requirements.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          {job.skills.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-base font-semibold">Skills</h2>
              <div className="flex flex-wrap gap-1.5">
                {job.skills.map((s) => (
                  <Badge key={s} variant="secondary" className="mono">
                    {s}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Application Card */}
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <h2 className="text-base font-semibold">Apply for this role</h2>

          {job.externalUrl ? (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">
                This employer accepts applications through their external portal.
              </p>
              <a
                href={job.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary text-primary-foreground h-10 text-sm font-semibold"
              >
                Apply externally <ExternalLink className="size-4" />
              </a>
            </div>
          ) : application ? (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="size-4" />
                Application submitted
              </div>
              <p className="text-xs text-muted-foreground mono">
                Status: {application.status}
              </p>
            </div>
          ) : (
            <form onSubmit={handleApply} className="space-y-3">
              {error && (
                <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {error}
                </div>
              )}
              <div className="space-y-1">
                <label className="text-xs font-semibold">Why are you a fit?</label>
                <Textarea
                  required
                  minLength={10}
                  rows={4}
                  placeholder="Highlight relevant projects, stack experience, or coursework…"
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">
                  Portfolio or CV link (optional)
                </label>
                <Input
                  type="url"
                  placeholder="https://github.com/you or drive link"
                  value={cvUrl}
                  onChange={(e) => setCvUrl(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={submitting} className="w-full h-10">
                {submitting && <Loader2 className="size-4 animate-spin" />}
                {isAuthenticated ? "Submit application" : "Sign in to apply"}
              </Button>
            </form>
          )}

          {job.organization.bio && (
            <div className="pt-3 border-t border-border space-y-1">
              <div className="text-xs font-semibold">
                About {job.organization.name}
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {job.organization.bio}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

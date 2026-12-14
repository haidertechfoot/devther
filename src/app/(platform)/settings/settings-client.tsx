"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";

export function SettingsClient({
  user,
  availableRoles,
  currentRoles,
  testingMode,
}: {
  user: {
    name: string;
    email: string;
    profile: {
      username: string;
      headline: string | null;
      bio: string | null;
      country: string | null;
      timezone: string | null;
      status: string | null;
      skills: string[];
      github: string | null;
      linkedin: string | null;
      portfolio: string | null;
      visibility: string;
    } | null;
  };
  availableRoles: string[];
  currentRoles: string[];
  testingMode: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [headline, setHeadline] = useState(user.profile?.headline || "");
  const [bio, setBio] = useState(user.profile?.bio || "");
  const [country, setCountry] = useState(user.profile?.country || "");
  const [github, setGithub] = useState(user.profile?.github || "");
  const [portfolio, setPortfolio] = useState(user.profile?.portfolio || "");
  const [skillsRaw, setSkillsRaw] = useState((user.profile?.skills || []).join(", "));
  const [visibility, setVisibility] = useState<"PUBLIC" | "MEMBERS" | "PRIVATE">(
    (user.profile?.visibility as any) || "PUBLIC"
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [testRole, setTestRole] = useState(currentRoles[0] || "MEMBER");
  const [testRoleKey, setTestRoleKey] = useState("");
  const [roleError, setRoleError] = useState<string | null>(null);
  const elevatedTestRoles = new Set([
    "SUPER_ADMIN",
    "PLATFORM_ADMIN",
    "COMMUNITY_MOD",
    "ORG_ADMIN",
    "UNI_ADMIN",
    "MENTOR",
    "RECRUITER",
  ]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setRoleError(null);
    try {
      const res = await fetch("/api/v1/profiles/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          headline: headline || null,
          bio: bio || null,
          country: country || null,
          github: github || null,
          portfolio: portfolio || null,
          skills: skillsRaw.split(",").map((s) => s.trim()).filter(Boolean),
          visibility,
          testRole: testingMode ? testRole : undefined,
          testRoleKey: testingMode ? testRoleKey : undefined,
        }),
      });
      if (res.ok) {
        setSaved(true);
        router.refresh();
      } else {
        const data = await res.json();
        if (data.message?.includes("role")) {
          setRoleError(data.message);
        }
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Settings &amp; Privacy</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your profile, visibility controls, and data portability.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-border bg-card p-6 space-y-4"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold">Full name</label>
            <Input required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold">Email</label>
            <Input disabled value={user.email} className="bg-muted/40" />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold">Headline</label>
          <Input value={headline} onChange={(e) => setHeadline(e.target.value)} />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold">Bio</label>
          <Textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold">Country</label>
            <Input value={country} onChange={(e) => setCountry(e.target.value)} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold">Profile visibility</label>
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as any)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="PUBLIC">Public (everyone)</option>
              <option value="MEMBERS">Signed-in members only</option>
              <option value="PRIVATE">Private</option>
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold">Skills (comma-separated)</label>
          <Input value={skillsRaw} onChange={(e) => setSkillsRaw(e.target.value)} />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold">GitHub URL</label>
            <Input value={github} onChange={(e) => setGithub(e.target.value)} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold">Portfolio URL</label>
            <Input value={portfolio} onChange={(e) => setPortfolio(e.target.value)} />
          </div>
        </div>

        {testingMode && (
          <div className="rounded-2xl border border-warning/40 bg-warning/10 p-6 space-y-3">
            <div>
              <h2 className="text-base font-semibold">Testing role</h2>
              <p className="text-xs text-muted-foreground mt-1">
                Optional testing role. Elevated roles require an administration key.
              </p>
            </div>
            <select
              value={testRole}
              onChange={(event) => {
                setTestRole(event.target.value);
                setTestRoleKey("");
              }}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="MEMBER">Member</option>
              {availableRoles
                .filter((role) => role !== "MEMBER")
                .map((role) => <option key={role} value={role}>{role}</option>)}
            </select>
            {elevatedTestRoles.has(testRole) && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Administration key</label>
                <Input
                  type="password"
                  value={testRoleKey}
                  onChange={(event) => setTestRoleKey(event.target.value)}
                  placeholder="Enter administration key"
                />
              </div>
            )}
            {roleError && (
              <p className="text-xs text-red-600 mt-2">{roleError}</p>
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          {saved ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-4" /> Changes saved
            </span>
          ) : (
            <span />
          )}
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            Save changes
          </Button>
        </div>
      </form>

      <div className="rounded-2xl border border-border bg-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold">Account Data Export</h2>
          <p className="text-xs text-muted-foreground mt-1">
            Download a JSON copy of your profile, posts, memberships, and applications.
          </p>
        </div>
        <a
          href="/api/v1/profiles/me?export=1"
          className="inline-flex items-center justify-center gap-2 rounded-full border border-foreground/25 px-4 h-9 text-xs font-semibold hover:bg-accent shrink-0"
        >
          <Download className="size-3.5" />
          Export JSON
        </a>
      </div>
    </div>
  );
}

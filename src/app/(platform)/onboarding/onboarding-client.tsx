"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";

export function OnboardingClient({
  defaultName,
  existingUsername,
  testingMode,
}: {
  defaultName: string;
  existingUsername: string | null;
  testingMode: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const nextUrl =
    redirectParam && redirectParam.startsWith("/") && !redirectParam.startsWith("//")
      ? redirectParam
      : "/feed";

  const [username, setUsername] = useState(
    existingUsername ||
      defaultName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 20) ||
      ""
  );
  const [status, setStatus] = useState<"STUDENT" | "GRADUATE" | "PROFESSIONAL">("STUDENT");
  const [testRole, setTestRole] = useState("MEMBER");
  const [testRoleKey, setTestRoleKey] = useState("");
  const elevatedTestRoles = new Set([
    "SUPER_ADMIN",
    "PLATFORM_ADMIN",
    "COMMUNITY_MOD",
    "ORG_ADMIN",
    "UNI_ADMIN",
    "MENTOR",
    "RECRUITER",
  ]);
  const [headline, setHeadline] = useState("");
  const [country, setCountry] = useState("");
  const [timezone, setTimezone] = useState(
    Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
  );
  const [skillsRaw, setSkillsRaw] = useState("TypeScript, React, PostgreSQL");
  const [interestsRaw, setInterestsRaw] = useState("Open Source, Backend Systems");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/v1/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim().toLowerCase(),
          status,
          headline: headline.trim() || "DEVTHER Member",
          bio: bio.trim() || "",
          country: country.trim() || "Global",
          timezone: timezone.trim() || "UTC",
          skills: skillsRaw.split(",").map((s) => s.trim()).filter(Boolean),
          interests: interestsRaw.split(",").map((s) => s.trim()).filter(Boolean),
          testRole: testRole,
          testRoleKey,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error?.message || "Could not save profile.");
        setSaving(false);
        return;
      }
      router.push(nextUrl);
      router.refresh();
    } catch {
      setError("Network error while saving onboarding.");
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-4 space-y-6">
      <div>
        <div className="text-xs mono text-primary font-semibold uppercase tracking-wider">
          Profile Setup
        </div>
        <h1 className="text-3xl font-semibold tracking-tight mt-1">
          Tell the network what you build.
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          You can update or skip any optional field anytime in Settings.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-border bg-card p-6 space-y-4"
      >
        {error && (
          <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Username</label>
            <Input
              required
              minLength={3}
              className="mono"
              placeholder="ada_lovelace"
              value={username}
              onChange={(e) =>
                setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))
              }
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Current stage</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="STUDENT">University Student</option>
              <option value="GRADUATE">Recent Graduate / Early Career</option>
              <option value="PROFESSIONAL">Industry Professional</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold">Headline</label>
          <Input
            placeholder="e.g. CS Undergrad · Building TypeScript & Postgres tools"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Country / Region</label>
            <Input
              placeholder="e.g. Pakistan, Germany, Nigeria"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Time zone</label>
            <Input
              className="mono text-xs"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold">Skills (comma-separated)</label>
          <Input
            value={skillsRaw}
            onChange={(e) => setSkillsRaw(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold">Interests (comma-separated)</label>
          <Input
            value={interestsRaw}
            onChange={(e) => setInterestsRaw(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold">Short bio (optional)</label>
          <Textarea
            rows={3}
            placeholder="What are you learning or hoping to build next?"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
        </div>

        {testingMode && (
          <div className="rounded-xl border border-warning/40 bg-warning/10 p-3 space-y-1.5">
            <label className="text-xs font-semibold">Select Role</label>
            <select
              value={testRole}
              onChange={(event) => setTestRole(event.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="MEMBER">Member</option>
              <option value="STUDENT">Student</option>
              <option value="GRADUATE">Graduate</option>
              <option value="PROFESSIONAL">Professional</option>
              <option value="MENTOR">Mentor</option>
              <option value="RECRUITER">Recruiter</option>
              <option value="COMMUNITY_MOD">Community Admin / Moderator</option>
              <option value="ORG_ADMIN">Organization Admin</option>
              <option value="UNI_ADMIN">University Admin</option>
              <option value="PLATFORM_ADMIN">Platform Admin</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
            <p className="text-[11px] text-muted-foreground">
              Testing mode only. Remove this selector before public launch.
            </p>

            {elevatedTestRoles.has(testRole) && (
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-semibold">Administration key</label>
                <Input
                  type="password"
                  required
                  placeholder="Enter administration key"
                  value={testRoleKey}
                  onChange={(event) => setTestRoleKey(event.target.value)}
                />
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => router.push(nextUrl)}
          >
            Skip for now
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Check className="size-4" />
            )}
            Save &amp; continue
          </Button>
        </div>
      </form>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sparkles, Star, Search, Globe, Plus, X, Loader2, Check } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Badge } from "@/shared/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";

export interface MentorCardItem {
  id: string;
  userId: string;
  title: string | null;
  company: string | null;
  bio: string | null;
  expertise: string[];
  topics: string[];
  languages: string[];
  sessionFormat: string | null;
  rating: number;
  user: {
    id: string;
    name: string;
    image: string | null;
    profile: { username: string; country: string | null } | null;
  };
}

export function MentorsClient({
  initialMentors,
  initialSent,
  initialReceived,
  currentUserId,
}: {
  initialMentors: MentorCardItem[];
  initialSent: any[];
  initialReceived: any[];
  currentUserId: string | null;
}) {
  const router = useRouter();
  const [mentors, setMentors] = useState(initialMentors);
  const [sent, setSent] = useState(initialSent);
  const [received, setReceived] = useState(initialReceived);
  const [query, setQuery] = useState("");

  // Request modal
  const [selectedMentor, setSelectedMentor] = useState<MentorCardItem | null>(null);
  const [topic, setTopic] = useState("");
  const [message, setMessage] = useState("");
  const [sendingReq, setSendingReq] = useState(false);
  const [reqError, setReqError] = useState<string | null>(null);

  // Become mentor modal
  const [becomeOpen, setBecomeOpen] = useState(false);
  const [mTitle, setMTitle] = useState("");
  const [mCompany, setMCompany] = useState("");
  const [mBio, setMBio] = useState("");
  const [mExpertise, setMExpertise] = useState("");
  const [mTopics, setMTopics] = useState("");
  const [savingMentor, setSavingMentor] = useState(false);

  const filtered = mentors.filter((m) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      m.user.name.toLowerCase().includes(q) ||
      (m.title || "").toLowerCase().includes(q) ||
      (m.company || "").toLowerCase().includes(q) ||
      m.expertise.some((e) => e.toLowerCase().includes(q)) ||
      m.topics.some((t) => t.toLowerCase().includes(q))
    );
  });

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMentor) return;
    setReqError(null);
    setSendingReq(true);
    try {
      const res = await fetch("/api/v1/mentors/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mentorId: selectedMentor.userId,
          topic,
          message,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setReqError(json.error?.message || "Could not send request.");
        setSendingReq(false);
        return;
      }
      setSent((prev) => [
        { ...json.data, mentor: { name: selectedMentor.user.name } },
        ...prev,
      ]);
      setSelectedMentor(null);
      setTopic("");
      setMessage("");
    } catch {
      setReqError("Network error while sending request.");
    } finally {
      setSendingReq(false);
    }
  };

  const handleRespond = async (id: string, status: "ACCEPTED" | "DECLINED") => {
    const res = await fetch("/api/v1/mentors/requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setReceived((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r))
      );
    }
  };

  const handleBecomeMentor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMentor(true);
    try {
      const res = await fetch("/api/v1/mentors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: mTitle,
          company: mCompany || null,
          bio: mBio,
          expertise: mExpertise.split(",").map((s) => s.trim()).filter(Boolean),
          topics: mTopics.split(",").map((s) => s.trim()).filter(Boolean),
        }),
      });
      if (res.ok) {
        setBecomeOpen(false);
        router.refresh();
      }
    } finally {
      setSavingMentor(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
            Mentors
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Structured 1:1 guidance from engineers, founders, and researchers.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            if (!currentUserId) {
              router.push(`/auth?redirect=${encodeURIComponent("/mentors")}`);
              return;
            }
            setBecomeOpen(true);
          }}
        >
          <Plus className="size-4" />
          <span className="hidden sm:inline">Offer mentorship</span>
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by skill, company, or topic…"
          className="pl-9 bg-muted/40"
        />
      </div>

      {/* Mentor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((mentor) => (
          <div
            key={mentor.id}
            data-slot="card"
            className="rounded-2xl border border-border bg-card p-5 flex flex-col gap-3 hover-lift"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar className="size-12">
                  <AvatarImage src={mentor.user.image || undefined} />
                  <AvatarFallback className="font-bold bg-primary/15 text-primary">
                    {mentor.user.name[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <Link
                    href={
                      mentor.user.profile?.username
                        ? `/u/${mentor.user.profile.username}`
                        : "#"
                    }
                    className="font-semibold hover:underline truncate block"
                  >
                    {mentor.user.name}
                  </Link>
                  <div className="text-xs text-muted-foreground truncate">
                    {mentor.title}
                    {mentor.company ? ` @ ${mentor.company}` : ""}
                  </div>
                </div>
              </div>
              <div className="inline-flex items-center gap-1 text-xs font-semibold mono text-amber-600 dark:text-amber-400 shrink-0">
                <Star className="size-3.5 fill-current" />
                {mentor.rating.toFixed(1)}
              </div>
            </div>

            {mentor.bio && (
              <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">
                {mentor.bio}
              </p>
            )}

            <div className="flex flex-wrap gap-1.5">
              {mentor.expertise.map((skill) => (
                <Badge key={skill} variant="secondary" className="mono text-[10px]">
                  {skill}
                </Badge>
              ))}
            </div>

            <div className="mt-auto pt-3 border-t border-border/60 flex items-center justify-between gap-3">
              <div className="text-xs text-muted-foreground mono flex items-center gap-2">
                <Globe className="size-3.5" />
                <span>{mentor.languages.join(", ")}</span>
              </div>
              {currentUserId !== mentor.userId && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    if (!currentUserId) {
                      router.push(`/auth?redirect=${encodeURIComponent("/mentors")}`);
                      return;
                    }
                    setSelectedMentor(mentor);
                  }}
                >
                  Request session
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* User's Mentorship Requests */}
      {currentUserId && (sent.length > 0 || received.length > 0) && (
        <div className="grid md:grid-cols-2 gap-4 pt-4">
          {received.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
              <h2 className="text-base font-semibold">Incoming requests</h2>
              {received.map((req) => (
                <div
                  key={req.id}
                  className="rounded-xl border border-border p-3 space-y-2 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{req.requester?.name}</span>
                    <Badge variant="secondary">{req.status}</Badge>
                  </div>
                  <div className="text-xs font-medium">{req.topic}</div>
                  <p className="text-xs text-muted-foreground">{req.message}</p>
                  {req.status === "PENDING" && (
                    <div className="flex gap-2 pt-1">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleRespond(req.id, "ACCEPTED")}
                      >
                        <Check className="size-3.5" /> Accept
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => handleRespond(req.id, "DECLINED")}
                      >
                        Decline
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {sent.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
              <h2 className="text-base font-semibold">Your sent requests</h2>
              {sent.map((req) => (
                <div
                  key={req.id}
                  className="rounded-xl border border-border p-3 space-y-1 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">To {req.mentor?.name}</span>
                    <Badge variant={req.status === "ACCEPTED" ? "success" : "secondary"}>
                      {req.status}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">{req.topic}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Request Session Modal */}
      {selectedMentor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setSelectedMentor(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-card p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                Request session with {selectedMentor.user.name}
              </h2>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setSelectedMentor(null)}
              >
                <X className="size-4" />
              </Button>
            </div>
            {reqError && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {reqError}
              </div>
            )}
            <form onSubmit={handleRequestSubmit} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Topic</label>
                <Input
                  required
                  placeholder="e.g. Portfolio review & backend internship prep"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Goals & context</label>
                <Textarea
                  required
                  minLength={10}
                  rows={4}
                  placeholder="Share what you are building and specific questions you want to cover…"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setSelectedMentor(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={sendingReq}>
                  {sendingReq && <Loader2 className="size-4 animate-spin" />}
                  Send request
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Become Mentor Modal */}
      {becomeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setBecomeOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-card p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Sparkles className="size-4 text-primary" />
                Mentor profile
              </h2>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setBecomeOpen(false)}
              >
                <X className="size-4" />
              </Button>
            </div>
            <form onSubmit={handleBecomeMentor} className="space-y-3">
              <Input
                required
                placeholder="Your role title (e.g. Senior Backend Engineer)"
                value={mTitle}
                onChange={(e) => setMTitle(e.target.value)}
              />
              <Input
                placeholder="Company or organization (optional)"
                value={mCompany}
                onChange={(e) => setMCompany(e.target.value)}
              />
              <Input
                required
                placeholder="Expertise (comma-separated: Go, Postgres, Careers)"
                value={mExpertise}
                onChange={(e) => setMExpertise(e.target.value)}
              />
              <Input
                required
                placeholder="Session topics (comma-separated: Resume Review, Architecture)"
                value={mTopics}
                onChange={(e) => setMTopics(e.target.value)}
              />
              <Textarea
                required
                minLength={20}
                rows={3}
                placeholder="How can you help students and early-career builders?"
                value={mBio}
                onChange={(e) => setMBio(e.target.value)}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setBecomeOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={savingMentor}>
                  {savingMentor && <Loader2 className="size-4 animate-spin" />}
                  Publish profile
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

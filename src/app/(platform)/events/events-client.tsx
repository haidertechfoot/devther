"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, MapPin, Users, Plus, X, Loader2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Badge } from "@/shared/ui/badge";

export interface EventCardItem {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  category: string;
  organizerName: string | null;
  startTime: string;
  endTime: string;
  location: string | null;
  isOnline: boolean;
  capacity: number | null;
  registeredCount: number;
  userStatus: string | null;
}

export function EventsClient({
  initialEvents,
  isAuthenticated,
}: {
  initialEvents: EventCardItem[];
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [events, setEvents] = useState(initialEvents);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Workshop");
  const [startTime, setStartTime] = useState("");
  const [location, setLocation] = useState("Online");
  const [capacity, setCapacity] = useState("100");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleToggleRegistration = async (ev: EventCardItem) => {
    if (!isAuthenticated) {
      router.push(`/auth?redirect=${encodeURIComponent("/events")}`);
      return;
    }

    setBusyId(ev.id);
    try {
      if (ev.userStatus) {
        const res = await fetch(`/api/v1/events?eventId=${ev.id}`, {
          method: "DELETE",
        });
        if (res.ok) {
          setEvents((prev) =>
            prev.map((item) =>
              item.id === ev.id
                ? {
                    ...item,
                    userStatus: null,
                    registeredCount:
                      ev.userStatus === "REGISTERED"
                        ? Math.max(0, item.registeredCount - 1)
                        : item.registeredCount,
                  }
                : item
            )
          );
        }
      } else {
        const res = await fetch("/api/v1/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "register", eventId: ev.id }),
        });
        if (res.ok) {
          const json = await res.json();
          const newStatus = json.data.status;
          setEvents((prev) =>
            prev.map((item) =>
              item.id === ev.id
                ? {
                    ...item,
                    userStatus: newStatus,
                    registeredCount:
                      newStatus === "REGISTERED"
                        ? item.registeredCount + 1
                        : item.registeredCount,
                  }
                : item
            )
          );
        }
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const start = new Date(startTime);
      const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
      const res = await fetch("/api/v1/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          description,
          startTime: start.toISOString(),
          endTime: end.toISOString(),
          location,
          isOnline: location.toLowerCase().includes("online"),
          capacity: capacity ? Number(capacity) : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error?.message || "Could not create event.");
        setSubmitting(false);
        return;
      }
      setEvents((prev) => [
        ...prev,
        {
          ...json.data,
          registeredCount: 0,
          userStatus: null,
        },
      ]);
      setModalOpen(false);
      setTitle("");
      setDescription("");
    } catch {
      setError("Network error while creating event.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
            Events
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Hackathons, technical workshops, and campus-to-industry meetups.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            if (!isAuthenticated) {
              router.push(`/auth?redirect=${encodeURIComponent("/events")}`);
              return;
            }
            setModalOpen(true);
          }}
        >
          <Plus className="size-4" />
          <span className="hidden sm:inline">Host event</span>
        </Button>
      </div>

      <div className="space-y-3">
        {events.map((ev) => {
          const d = new Date(ev.startTime);
          const month = d.toLocaleDateString("en-US", { month: "short" });
          const day = d.toLocaleDateString("en-US", { day: "2-digit" });
          const time = d.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          });

          return (
            <div
              key={ev.id}
              data-slot="card"
              className="rounded-2xl border border-border bg-card p-5 hover-lift flex flex-col sm:flex-row gap-4 sm:items-center"
            >
              <div className="size-16 rounded-2xl bg-primary/10 text-primary flex flex-col items-center justify-center shrink-0">
                <span className="text-[11px] font-bold uppercase mono">
                  {month}
                </span>
                <span className="text-xl font-bold leading-none mono">{day}</span>
              </div>

              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{ev.category}</Badge>
                  {ev.organizerName && (
                    <span className="text-xs text-muted-foreground">
                      by {ev.organizerName}
                    </span>
                  )}
                </div>
                <h2 className="text-lg font-semibold leading-snug">
                  {ev.title}
                </h2>
                {ev.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {ev.description}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground mono pt-1">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="size-3.5" />
                    {time} (local time)
                  </span>
                  {ev.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5" />
                      {ev.location}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Users className="size-3.5" />
                    {ev.registeredCount}
                    {ev.capacity ? ` / ${ev.capacity}` : ""} registered
                  </span>
                </div>
              </div>

              <div className="shrink-0">
                <Button
                  type="button"
                  variant={ev.userStatus ? "outline" : "default"}
                  disabled={busyId === ev.id}
                  onClick={() => handleToggleRegistration(ev)}
                >
                  {busyId === ev.id
                    ? "…"
                    : ev.userStatus === "REGISTERED"
                    ? "Registered ✓"
                    : ev.userStatus === "WAITLISTED"
                    ? "Waitlisted"
                    : "Register"}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-card p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Host an event</h2>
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
            <form onSubmit={handleCreate} className="space-y-3">
              <Input
                required
                placeholder="Event title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="Workshop">Workshop</option>
                  <option value="Hackathon">Hackathon</option>
                  <option value="Meetup">Meetup</option>
                  <option value="AMA">AMA</option>
                </select>
                <Input
                  type="number"
                  min={1}
                  placeholder="Capacity"
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                />
              </div>
              <Input
                required
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
              <Input
                required
                placeholder="Venue or meeting link"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
              <Textarea
                required
                minLength={15}
                rows={3}
                placeholder="Agenda and what attendees will learn…"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting && <Loader2 className="size-4 animate-spin" />}
                  Create event
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

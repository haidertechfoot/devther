"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Users, FileText, Briefcase, ShieldAlert, Check, X } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";

export function AdminClient({
  metrics,
  initialReports,
  initialOrgs,
  initialUnis,
  auditLogs,
  users,
  roles,
  communities,
  posts,
  comments,
}: {
  metrics: { users: number; posts: number; jobs: number; pendingReports: number };
  initialReports: any[];
  initialOrgs: any[];
  initialUnis: any[];
  auditLogs: any[];
  users: any[];
  roles: any[];
  communities: any[];
  posts: any[];
  comments: any[];
}) {
  const router = useRouter();
  const [reports, setReports] = useState(initialReports);
  const [orgs, setOrgs] = useState(initialOrgs);
  const [unis, setUnis] = useState(initialUnis);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [roleSelections, setRoleSelections] = useState<Record<string, string>>({});
  const [moderatorSelections, setModeratorSelections] = useState<Record<string, string>>({});

  const act = async (payload: {
    actionType:
      | "RESOLVE_REPORT"
      | "VERIFY_ORG"
      | "VERIFY_UNI"
      | "ASSIGN_ROLE"
      | "REMOVE_ROLE"
      | "SET_USER_STATUS"
      | "DELETE_POST"
      | "DELETE_COMMENT"
      | "ADD_COMMUNITY_MODERATOR"
      | "REMOVE_COMMUNITY_MODERATOR";
    id?: string;
    userId?: string;
    roleName?: string;
    status?: "RESOLVED" | "DISMISSED" | "ACTIVE" | "SUSPENDED";
    communityId?: string;
    targetId?: string;
    note?: string;
  }) => {
    const busyKey = payload.id || payload.userId || payload.targetId || payload.communityId || "admin";
    setBusyId(busyKey);
    try {
      const res = await fetch("/api/v1/admin/reports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        if (payload.actionType === "RESOLVE_REPORT") {
          setReports((prev) =>
            prev.map((r) =>
              r.id === payload.id ? { ...r, status: payload.status } : r
            )
          );
        } else if (payload.actionType === "VERIFY_ORG") {
          setOrgs((prev) => prev.filter((o) => o.id !== payload.id));
        } else if (payload.actionType === "VERIFY_UNI") {
          setUnis((prev) => prev.filter((u) => u.id !== payload.id));
        }
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs mono text-primary font-semibold uppercase tracking-wider">
          Operations &amp; Governance
        </div>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight mt-1">
          Admin &amp; Moderation Console
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Live platform metrics, report queue, verification workflow, and audit trail.
        </p>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Users", value: metrics.users, icon: Users },
          { label: "Published Posts", value: metrics.posts, icon: FileText },
          { label: "Active Roles", value: metrics.jobs, icon: Briefcase },
          { label: "Pending Reports", value: metrics.pendingReports, icon: ShieldAlert },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-border bg-card p-5 space-y-2"
          >
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{item.label}</span>
              <item.icon className="size-4 text-primary" />
            </div>
            <div className="text-2xl font-bold mono">{item.value}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Moderation Queue */}
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <h2 className="text-base font-semibold">Moderation Reports</h2>
          {reports.length === 0 ? (
            <p className="text-xs text-muted-foreground">No reports submitted yet.</p>
          ) : (
            <div className="space-y-2.5">
              {reports.map((rep) => (
                <div
                  key={rep.id}
                  className="rounded-xl border border-border p-3.5 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold mono">
                      {rep.targetType} · {rep.targetId.slice(0, 8)}
                    </span>
                    <Badge
                      variant={
                        rep.status === "PENDING"
                          ? "warning"
                          : rep.status === "RESOLVED"
                          ? "success"
                          : "secondary"
                      }
                    >
                      {rep.status}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground">{rep.reason}</p>
                  <div className="text-[11px] text-muted-foreground">
                    Reported by {rep.reporter?.name || "Member"}
                  </div>
                  {rep.status === "PENDING" && (
                    <div className="flex gap-2 pt-1">
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId === rep.id}
                        onClick={() =>
                          act({
                            actionType: "RESOLVE_REPORT",
                            id: rep.id,
                            status: "RESOLVED",
                          })
                        }
                      >
                        <Check className="size-3.5" /> Resolve
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={busyId === rep.id}
                        onClick={() =>
                          act({
                            actionType: "RESOLVE_REPORT",
                            id: rep.id,
                            status: "DISMISSED",
                          })
                        }
                      >
                        <X className="size-3.5" /> Dismiss
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending Verifications */}
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <h2 className="text-base font-semibold">Pending Verifications</h2>
          {orgs.length === 0 && unis.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              All organizations and universities are verified.
            </p>
          ) : (
            <div className="space-y-2.5">
              {orgs.map((org) => (
                <div
                  key={org.id}
                  className="rounded-xl border border-border p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-semibold">{org.name}</div>
                    <div className="text-[11px] mono text-muted-foreground">
                      Organization · {org.website || org.slug}
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={busyId === org.id}
                    onClick={() => act({ actionType: "VERIFY_ORG", id: org.id })}
                  >
                    <ShieldCheck className="size-3.5" /> Verify
                  </Button>
                </div>
              ))}

              {unis.map((uni) => (
                <div
                  key={uni.id}
                  className="rounded-xl border border-border p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-semibold">{uni.name}</div>
                    <div className="text-[11px] mono text-muted-foreground">
                      University · {uni.country}
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={busyId === uni.id}
                    onClick={() => act({ actionType: "VERIFY_UNI", id: uni.id })}
                  >
                    <ShieldCheck className="size-3.5" /> Verify
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Audit Logs */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <h2 className="text-base font-semibold">Append-Only Audit Trail</h2>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-muted-foreground">No administrative events recorded yet.</p>
        ) : (
          <div className="divide-y divide-border/60 text-xs">
            {auditLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="mono">
                  <span className="font-semibold text-foreground">{log.action}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    on {log.entity} ({log.entityId?.slice(0, 8)})
                  </span>
                </div>
                <span className="mono text-muted-foreground">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid xl:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold">User &amp; Role Administration</h2>
            <p className="text-xs text-muted-foreground mt-1">
              Only platform administrators can change roles or account status.
            </p>
          </div>
          {users.length === 0 ? (
            <p className="text-xs text-muted-foreground">No registered users.</p>
          ) : (
            <div className="space-y-2 max-h-[420px] overflow-y-auto">
              {users.map((account: any) => {
                const accountRoles = account.roles.map((entry: any) => entry.role.name);
                const selectedRole = roleSelections[account.id] || roles[0]?.name || "MEMBER";
                return (
                  <div key={account.id} className="rounded-xl border border-border p-3 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{account.name}</div>
                        <div className="text-[11px] mono text-muted-foreground truncate">
                          {account.email}
                        </div>
                        <div className="text-[10px] text-muted-foreground mt-1">
                          {accountRoles.join(", ") || "No role"} · {account.status}
                        </div>
                      </div>
                      <Badge
                        variant={
                          account.status === "SUSPENDED" ? "destructive" : "success"
                        }
                      >
                        {account.status}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={selectedRole}
                        onChange={(event) =>
                          setRoleSelections((prev) => ({
                            ...prev,
                            [account.id]: event.target.value,
                          }))
                        }
                        className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                      >
                        {roles.map((role: any) => (
                          <option key={role.id} value={role.name}>
                            {role.name}
                          </option>
                        ))}
                      </select>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          act({
                            actionType: "ASSIGN_ROLE",
                            userId: account.id,
                            roleName: selectedRole,
                          })
                        }
                      >
                        Assign
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          act({
                            actionType: "REMOVE_ROLE",
                            userId: account.id,
                            roleName: selectedRole,
                          })
                        }
                      >
                        Remove
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={
                          account.status === "SUSPENDED" ? "outline" : "destructive"
                        }
                        onClick={() =>
                          act({
                            actionType: "SET_USER_STATUS",
                            userId: account.id,
                            status:
                              account.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED",
                          })
                        }
                      >
                        {account.status === "SUSPENDED" ? "Reactivate" : "Suspend"}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold">Community Moderators</h2>
            <p className="text-xs text-muted-foreground mt-1">
              Assign or remove moderators for a specific community.
            </p>
          </div>
          {communities.length === 0 ? (
            <p className="text-xs text-muted-foreground">No communities created.</p>
          ) : (
            <div className="space-y-3 max-h-[420px] overflow-y-auto">
              {communities.map((community: any) => (
                <div key={community.id} className="rounded-xl border border-border p-3 space-y-2">
                  <div className="text-sm font-semibold">{community.name}</div>
                  <div className="text-[11px] mono text-muted-foreground">
                    c/{community.slug}
                  </div>
                  <select
                    value={moderatorSelections[community.id] || ""}
                    onChange={(event) =>
                      setModeratorSelections((prev) => ({
                        ...prev,
                        [community.id]: event.target.value,
                      }))
                    }
                    className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                  >
                    <option value="">Select user</option>
                    {users.map((account: any) => (
                      <option key={account.id} value={account.id}>
                        {account.name} · {account.email}
                      </option>
                    ))}
                  </select>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={!moderatorSelections[community.id]}
                      onClick={() =>
                        act({
                          actionType: "ADD_COMMUNITY_MODERATOR",
                          communityId: community.id,
                          userId: moderatorSelections[community.id],
                        })
                      }
                    >
                      Add moderator
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={!moderatorSelections[community.id]}
                      onClick={() =>
                        act({
                          actionType: "REMOVE_COMMUNITY_MODERATOR",
                          communityId: community.id,
                          userId: moderatorSelections[community.id],
                        })
                      }
                    >
                      Remove selected
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid xl:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <h2 className="text-base font-semibold">Posts</h2>
          {posts.length === 0 ? (
            <p className="text-xs text-muted-foreground">No posts.</p>
          ) : (
            <div className="space-y-2 max-h-[360px] overflow-y-auto">
              {posts.map((post: any) => (
                <div
                  key={post.id}
                  className="rounded-xl border border-border p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{post.title}</div>
                    <div className="text-[11px] text-muted-foreground truncate">
                      by {post.author?.name}
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => act({ actionType: "DELETE_POST", targetId: post.id })}
                  >
                    Delete
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <h2 className="text-base font-semibold">Comments</h2>
          {comments.length === 0 ? (
            <p className="text-xs text-muted-foreground">No comments.</p>
          ) : (
            <div className="space-y-2 max-h-[360px] overflow-y-auto">
              {comments.map((comment: any) => (
                <div
                  key={comment.id}
                  className="rounded-xl border border-border p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs line-clamp-2">{comment.content}</p>
                    <div className="text-[10px] text-muted-foreground mt-1">
                      by {comment.author?.name}
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => act({ actionType: "DELETE_COMMENT", targetId: comment.id })}
                  >
                    Delete
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Send, MessageSquare, Plus, Loader2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { cn } from "@/shared/lib/utils";

export function MessagesClient({
  currentUserId,
  initialRecipientId,
}: {
  currentUserId: string | null;
  initialRecipientId?: string;
}) {
  const [conversations, setConversations] = useState<any[]>([]);
  const [people, setPeople] = useState<any[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const loadConversations = async (selectId?: string) => {
    const url = selectId
      ? `/api/v1/messages?conversationId=${selectId}`
      : "/api/v1/messages";
    const res = await fetch(url);
    if (res.ok) {
      const json = await res.json();
      setConversations(json.data.conversations || []);
      setPeople(json.data.people || []);
      if (selectId) {
        setMessages(json.data.messages || []);
      } else if (json.data.conversations?.length > 0 && !activeId) {
        const firstId = json.data.conversations[0].id;
        setActiveId(firstId);
        const msgRes = await fetch(`/api/v1/messages?conversationId=${firstId}`);
        if (msgRes.ok) {
          const msgJson = await msgRes.json();
          setMessages(msgJson.data.messages || []);
        }
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!currentUserId) {
      setLoading(false);
      return;
    }
    const init = async () => {
      if (initialRecipientId && initialRecipientId !== currentUserId) {
        const res = await fetch("/api/v1/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ recipientId: initialRecipientId }),
        });
        if (res.ok) {
          const json = await res.json();
          const cid = json.data.conversationId;
          setActiveId(cid);
          await loadConversations(cid);
          return;
        }
      }
      await loadConversations();
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserId, initialRecipientId]);

  if (!currentUserId) {
    return (
      <div className="rounded-2xl border border-border bg-card p-10 text-center space-y-4 max-w-lg mx-auto my-8">
        <MessageSquare className="size-8 mx-auto text-primary" />
        <h1 className="text-2xl font-semibold">Direct Messages</h1>
        <p className="text-sm text-muted-foreground">
          Sign in to chat one-to-one with peers, mentors, and collaborators.
        </p>
        <div className="flex justify-center gap-3">
          <Link
            href="/auth?redirect=%2Fchat"
            className="inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground px-6 h-10 text-sm font-semibold"
          >
            Log in to Chat
          </Link>
          <Link
            href="/auth?mode=signup&redirect=%2Fchat"
            className="inline-flex items-center justify-center rounded-full border border-foreground/25 px-6 h-10 text-sm font-semibold hover:bg-accent"
          >
            Create account
          </Link>
        </div>
      </div>
    );
  }

  const selectConversation = async (cid: string) => {
    setActiveId(cid);
    const res = await fetch(`/api/v1/messages?conversationId=${cid}`);
    if (res.ok) {
      const json = await res.json();
      setMessages(json.data.messages || []);
    }
  };

  const startConversationWith = async (recipientId: string) => {
    setPickerOpen(false);
    const res = await fetch("/api/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipientId }),
    });
    if (res.ok) {
      const json = await res.json();
      const cid = json.data.conversationId;
      setActiveId(cid);
      await loadConversations(cid);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId || !draft.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: activeId, content: draft }),
      });
      if (res.ok) {
        const json = await res.json();
        setMessages((prev) => [...prev, json.data.message]);
        setDraft("");
        await loadConversations(activeId);
      }
    } finally {
      setSending(false);
    }
  };

  const activeConv = conversations.find((c) => c.id === activeId);
  const activePeer = activeConv?.members?.find(
    (m: any) => m.user.id !== currentUserId
  )?.user;

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden grid md:grid-cols-[300px_1fr] h-[calc(100vh-11rem)] min-h-[480px]">
      {/* Left Conversation List */}
      <div className="border-r border-border flex flex-col min-h-0">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h1 className="text-lg font-semibold">Chat</h1>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setPickerOpen((p) => !p)}
          >
            <Plus className="size-3.5" />
            New
          </Button>
        </div>

        {pickerOpen && (
          <div className="p-2 border-b border-border bg-muted/40 space-y-1 max-h-56 overflow-y-auto">
            <div className="px-2 py-1 text-[10px] mono uppercase text-muted-foreground">
              Start conversation with
            </div>
            {people.map((person) => (
              <button
                key={person.id}
                type="button"
                onClick={() => startConversationWith(person.id)}
                className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-accent text-left text-sm cursor-pointer"
              >
                <Avatar className="size-7">
                  <AvatarFallback className="text-xs">
                    {person.name[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="font-medium truncate">{person.name}</div>
                  {person.profile?.username && (
                    <div className="text-[11px] mono text-muted-foreground truncate">
                      @{person.profile.username}
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto divide-y divide-border/50">
          {loading ? (
            <div className="p-6 text-xs text-muted-foreground mono">
              Loading conversations…
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground space-y-2">
              <p>No conversations yet.</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setPickerOpen(true)}
              >
                Message a member
              </Button>
            </div>
          ) : (
            conversations.map((conv) => {
              const peer = conv.members?.find(
                (m: any) => m.user.id !== currentUserId
              )?.user;
              const lastMsg = conv.messages?.[0];
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => selectConversation(conv.id)}
                  className={cn(
                    "w-full p-3.5 flex items-center gap-3 text-left transition-colors cursor-pointer",
                    activeId === conv.id ? "bg-accent" : "hover:bg-accent/50"
                  )}
                >
                  <Avatar className="size-9 shrink-0">
                    <AvatarImage src={peer?.image || undefined} />
                    <AvatarFallback className="text-xs font-semibold">
                      {peer?.name?.[0] || "M"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate">
                      {peer?.name || "Member"}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {lastMsg ? lastMsg.content : "Start chatting…"}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Thread */}
      <div className="flex flex-col min-h-0">
        {activeId && activePeer ? (
          <>
            <div className="h-14 border-b border-border px-5 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar className="size-8">
                  <AvatarImage src={activePeer.image || undefined} />
                  <AvatarFallback className="text-xs">
                    {activePeer.name[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">
                    {activePeer.name}
                  </div>
                  {activePeer.profile?.username && (
                    <div className="text-[11px] mono text-muted-foreground">
                      @{activePeer.profile.username}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {messages.length === 0 ? (
                <div className="h-full grid place-items-center text-xs text-muted-foreground">
                  Say hello to {activePeer.name}.
                </div>
              ) : (
                messages.map((m) => {
                  const mine = m.senderId === currentUserId;
                  return (
                    <div
                      key={m.id}
                      className={cn(
                        "flex",
                        mine ? "justify-end" : "justify-start"
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                          mine
                            ? "bg-primary text-primary-foreground rounded-br-xs"
                            : "bg-muted text-foreground rounded-bl-xs"
                        )}
                      >
                        {m.content}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={sendMessage}
              className="p-3 border-t border-border flex items-center gap-2 shrink-0"
            >
              <Input
                placeholder={`Message ${activePeer.name}…`}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              <Button type="submit" disabled={sending || !draft.trim()}>
                {sending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
              </Button>
            </form>
          </>
        ) : (
          <div className="flex-1 grid place-items-center p-6 text-center text-sm text-muted-foreground">
            Select a conversation or start a new chat.
          </div>
        )}
      </div>
    </div>
  );
}

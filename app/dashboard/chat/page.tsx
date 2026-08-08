"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Send, X } from "lucide-react";
import { useAuth } from "@/lib/auth/context";

interface ConversationSummary {
  _id: string;
  userId: { _id: string; name: string; email: string; role: string } | null;
  lastMessageText: string;
  lastMessageAt: string;
  unreadByAdmin: number;
}

interface ChatMessageItem {
  _id: string;
  senderRole: "buyer" | "seller" | "hub_operator";
  text: string;
  createdAt: string;
}

const CONVERSATION_POLL_MS = 6000;
const MESSAGE_POLL_MS = 4000;

function initials(name?: string) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

function formatListDate(iso: string) {
  const date = new Date(iso);
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) {
    return date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  }
  return date.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function AdminChatPageInner() {
  const { firebaseUser } = useAuth();
  const searchParams = useSearchParams();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [listQuery, setListQuery] = useState("");
  const [messageQuery, setMessageQuery] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const authHeader = useCallback(async () => {
    if (!firebaseUser) return null;
    const token = await firebaseUser.getIdToken();
    return { Authorization: `Bearer ${token}` };
  }, [firebaseUser]);

  const loadConversations = useCallback(async () => {
    const headers = await authHeader();
    if (!headers) return;
    const res = await fetch("/api/chat/conversations", { headers });
    if (!res.ok) return;
    const data = await res.json();
    setConversations(data.conversations ?? []);
  }, [authHeader]);

  const loadMessages = useCallback(
    async (id: string) => {
      const headers = await authHeader();
      if (!headers) return;
      const res = await fetch(`/api/chat/conversations/${id}/messages`, { headers });
      if (!res.ok) return;
      const data = await res.json();
      setMessages(data.messages ?? []);
    },
    [authHeader]
  );

  const markRead = useCallback(
    async (id: string) => {
      const headers = await authHeader();
      if (!headers) return;
      await fetch(`/api/chat/conversations/${id}/read`, { method: "PATCH", headers });
      setConversations((prev) =>
        prev.map((c) => (c._id === id ? { ...c, unreadByAdmin: 0 } : c))
      );
    },
    [authHeader]
  );

  useEffect(() => {
    loadConversations();
    const interval = setInterval(loadConversations, CONVERSATION_POLL_MS);
    return () => clearInterval(interval);
  }, [loadConversations]);

  useEffect(() => {
    const conversationId = searchParams.get("conversationId");
    if (conversationId) setSelectedId(conversationId);
  }, [searchParams]);

  useEffect(() => {
    if (!selectedId) return;
    setMessageQuery("");
    loadMessages(selectedId);
    markRead(selectedId);
    const interval = setInterval(() => loadMessages(selectedId), MESSAGE_POLL_MS);
    return () => clearInterval(interval);
  }, [selectedId, loadMessages, markRead]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send() {
    const trimmed = text.trim();
    if (!trimmed || !selectedId || sending) return;
    setSending(true);
    setText("");
    const headers = await authHeader();
    if (!headers) {
      setSending(false);
      return;
    }
    const res = await fetch(`/api/chat/conversations/${selectedId}/messages`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ text: trimmed }),
    });
    if (res.ok) {
      const data = await res.json();
      setMessages((prev) => [...prev, data.message]);
      loadConversations();
    }
    setSending(false);
  }

  const selected = conversations.find((c) => c._id === selectedId);

  const filteredConversations = useMemo(() => {
    const q = listQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) =>
      [c.userId?.name, c.userId?.email, c.lastMessageText]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(q))
    );
  }, [conversations, listQuery]);

  const filteredMessages = useMemo(() => {
    const q = messageQuery.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter((m) => m.text.toLowerCase().includes(q));
  }, [messages, messageQuery]);

  return (
    <div className="grid grid-cols-1 gap-4 overflow-hidden rounded-lg border border-line md:grid-cols-[300px_1fr]">
      <div className="flex max-h-[34rem] flex-col overflow-hidden border-line md:border-r">
        <div className="border-b border-line px-3.5 py-3">
          <p className="text-[13.5px] font-semibold text-navy">Inquiries</p>
          <div className="relative mt-2.5">
            <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate/60" />
            <input
              value={listQuery}
              onChange={(e) => setListQuery(e.target.value)}
              placeholder="Find conversations…"
              className="w-full rounded-md border border-line py-1.5 pl-8 pr-2.5 text-[12.5px] outline-none focus:border-teal"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <p className="px-3.5 py-8 text-center text-[13px] text-slate">
              {conversations.length === 0 ? "No conversations yet" : "No matches"}
            </p>
          ) : (
            filteredConversations.map((c) => (
              <button
                key={c._id}
                type="button"
                onClick={() => setSelectedId(c._id)}
                className={`flex w-full items-start gap-2.5 border-b border-line px-3.5 py-3 text-left transition-colors last:border-b-0 hover:bg-surface ${
                  selectedId === c._id ? "bg-surface" : ""
                }`}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal/15 text-[12px] font-semibold text-teal-dark">
                  {initials(c.userId?.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`truncate text-[13px] ${
                        c.unreadByAdmin > 0 ? "font-bold text-navy" : "font-semibold text-navy"
                      }`}
                    >
                      {c.userId?.name ?? "User"}
                    </p>
                    <span className="shrink-0 text-[11px] text-slate/70">
                      {formatListDate(c.lastMessageAt)}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <p className="truncate text-[12px] text-slate">
                      {c.lastMessageText || "No messages yet"}
                    </p>
                    {c.unreadByAdmin > 0 && (
                      <span className="flex h-4.5 min-w-4.5 shrink-0 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
                        {c.unreadByAdmin > 9 ? "9+" : c.unreadByAdmin}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      <div className="flex h-[34rem] flex-col overflow-hidden">
        {!selected ? (
          <div className="flex flex-1 items-center justify-center text-[13px] text-slate">
            Select a conversation
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal/15 text-[12px] font-semibold text-teal-dark">
                  {initials(selected.userId?.name)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-semibold text-navy">
                    {selected.userId?.name}
                  </p>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-teal">
                    {selected.userId?.role?.replace("_", " ")}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <div className="relative hidden sm:block">
                  <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate/60" />
                  <input
                    value={messageQuery}
                    onChange={(e) => setMessageQuery(e.target.value)}
                    placeholder="Search messages…"
                    className="w-40 rounded-md border border-line py-1.5 pl-7 pr-2.5 text-[12px] outline-none focus:border-teal"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="flex items-center gap-1 text-[12.5px] font-semibold text-slate transition-colors hover:text-navy"
                >
                  <X size={14} />
                  Close
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto bg-surface/40 px-4 py-3">
              {filteredMessages.length === 0 ? (
                <p className="pt-8 text-center text-[13px] text-slate">
                  {messages.length === 0 ? "No messages yet" : "No matches"}
                </p>
              ) : (
                filteredMessages.map((m) => {
                  const fromAdmin = m.senderRole === "hub_operator";
                  return (
                    <div key={m._id} className={`flex ${fromAdmin ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[70%] rounded-lg px-3 py-2 text-[13px] ${
                          fromAdmin ? "bg-teal text-white" : "border border-line bg-white text-navy"
                        }`}
                      >
                        <p>{m.text}</p>
                        <p className={`mt-1 text-[10.5px] ${fromAdmin ? "text-white/70" : "text-slate/70"}`}>
                          {formatTime(m.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
              className="flex items-center gap-2 border-t border-line px-3 py-2.5"
            >
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type your response…"
                className="flex-1 rounded-md border border-line px-3 py-2 text-[13px] outline-none focus:border-teal"
              />
              <button
                type="submit"
                disabled={!text.trim() || sending}
                aria-label="Send message"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal text-white transition-colors hover:bg-teal-dark disabled:opacity-50"
              >
                <Send size={15} />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default function AdminChatPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-[13px] text-slate">Loading…</div>}>
      <AdminChatPageInner />
    </Suspense>
  );
}

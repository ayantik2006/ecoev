"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircle, Send, X } from "lucide-react";
import { useAuth } from "@/lib/auth/context";

interface ChatMessageItem {
  _id: string;
  senderRole: "buyer" | "seller" | "hub_operator";
  text: string;
  createdAt: string;
}

const POLL_MS = 8000;
const MESSAGE_POLL_MS = 4000;

export function ChatWidget() {
  const { firebaseUser, profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [unread, setUnread] = useState(0);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const authHeader = useCallback(async () => {
    if (!firebaseUser) return null;
    const token = await firebaseUser.getIdToken();
    return { Authorization: `Bearer ${token}` };
  }, [firebaseUser]);

  const loadConversation = useCallback(async () => {
    const headers = await authHeader();
    if (!headers) return;
    const res = await fetch("/api/chat/conversations", { headers });
    if (!res.ok) return;
    const data = await res.json();
    if (!data.conversation) return;
    setConversationId(data.conversation._id);
    setUnread(data.conversation.unreadByUser ?? 0);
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
      setUnread(0);
    },
    [authHeader]
  );

  useEffect(() => {
    if (!profile || profile.role === "hub_operator") return;
    loadConversation();
    const interval = setInterval(loadConversation, POLL_MS);
    return () => clearInterval(interval);
  }, [profile, loadConversation]);

  useEffect(() => {
    if (!open || !conversationId) return;
    loadMessages(conversationId);
    markRead(conversationId);
    const interval = setInterval(() => loadMessages(conversationId), MESSAGE_POLL_MS);
    return () => clearInterval(interval);
  }, [open, conversationId, loadMessages, markRead]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send() {
    const trimmed = text.trim();
    if (!trimmed || !conversationId || sending) return;
    setSending(true);
    setText("");
    const headers = await authHeader();
    if (!headers) {
      setSending(false);
      return;
    }
    const res = await fetch(`/api/chat/conversations/${conversationId}/messages`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ text: trimmed }),
    });
    if (res.ok) {
      const data = await res.json();
      setMessages((prev) => [...prev, data.message]);
    }
    setSending(false);
  }

  if (!profile || profile.role === "hub_operator") return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      <AnimatePresence>
        {open && (
          <motion.div
            key="panel"
            initial={{ opacity: 0, scale: 0.9, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 16 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            style={{ transformOrigin: "bottom right" }}
            className="mb-3 flex h-[28rem] w-80 max-w-[90vw] flex-col overflow-hidden rounded-lg border border-line bg-white shadow-[0_16px_36px_-14px_rgba(1,79,92,0.35)]"
          >
            <div className="flex items-center justify-between border-b border-line bg-navy px-3 py-2.5">
              <span className="pl-1 text-[13px] font-semibold text-white">EcoEV Support</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="flex h-7 w-7 items-center justify-center rounded-md text-white/80 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto px-3.5 py-3">
              {messages.length === 0 ? (
                <p className="pt-8 text-center text-[13px] text-slate">
                  Send a message and our team will get back to you.
                </p>
              ) : (
                messages.map((m) => {
                  const mine = m.senderRole !== "hub_operator";
                  return (
                    <div key={m._id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[80%] rounded-lg px-3 py-2 text-[13px] ${
                          mine ? "bg-teal text-white" : "bg-surface text-navy"
                        }`}
                      >
                        {m.text}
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
                placeholder="Type a message…"
                className="flex-1 rounded-md border border-line px-2.5 py-1.5 text-[13px] outline-none focus:border-teal"
              />
              <button
                type="submit"
                disabled={!text.trim() || sending}
                aria-label="Send message"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-teal text-white transition-colors hover:bg-teal-dark disabled:opacity-50"
              >
                <Send size={15} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        whileTap={{ scale: 0.92 }}
        aria-label={open ? "Close chat" : "Chat with support"}
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-14 w-14 items-center justify-center rounded-full bg-teal text-white shadow-[0_10px_24px_-8px_rgba(1,79,92,0.5)] transition-transform hover:scale-105"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={open ? "close" : "chat"}
            initial={{ rotate: -90, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            exit={{ rotate: 90, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="flex items-center justify-center"
          >
            {open ? <X size={22} /> : <MessageCircle size={22} />}
          </motion.span>
        </AnimatePresence>
        {!open && unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-semibold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </motion.button>
    </div>
  );
}

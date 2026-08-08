"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { useAuth } from "@/lib/auth/context";

interface NotificationItem {
  _id: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

const POLL_MS = 20000;

function timeAgo(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function NotificationBell() {
  const { firebaseUser, profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [markingAll, setMarkingAll] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    if (!firebaseUser) return;
    firebaseUser
      .getIdToken()
      .then((token) =>
        fetch("/api/notifications", { headers: { Authorization: `Bearer ${token}` } })
      )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        setItems(data.notifications ?? []);
        setUnreadCount(data.unreadCount ?? 0);
      })
      .catch(() => {});
  }, [firebaseUser]);

  useEffect(() => {
    if (!profile) return;
    load();
    const interval = setInterval(load, POLL_MS);
    return () => clearInterval(interval);
  }, [profile, load]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  async function markRead(id: string) {
    if (!firebaseUser) return;
    setItems((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    const token = await firebaseUser.getIdToken();
    await fetch(`/api/notifications/${id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async function markAllRead() {
    if (!firebaseUser || unreadCount === 0) return;
    setMarkingAll(true);
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
    const token = await firebaseUser.getIdToken();
    await fetch("/api/notifications/read-all", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    });
    setMarkingAll(false);
  }

  if (!profile) return null;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label="Notifications"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => !v);
          load();
        }}
        className="relative flex h-8 w-8 items-center justify-center rounded-md text-navy transition-colors hover:bg-surface"
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+8px)] w-80 max-w-[90vw] overflow-hidden rounded-lg border border-line bg-white shadow-[0_16px_36px_-14px_rgba(1,79,92,0.35)]"
        >
          <div className="flex items-center justify-between border-b border-line px-3.5 py-2.5">
            <span className="text-[13px] font-semibold text-navy">Notifications</span>
            <button
              type="button"
              onClick={markAllRead}
              disabled={unreadCount === 0 || markingAll}
              className="text-[12px] font-semibold text-teal transition-colors hover:text-teal-dark disabled:cursor-not-allowed disabled:text-slate/50"
            >
              Mark all read
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-3.5 py-8 text-center text-[13px] text-slate">No notifications yet</p>
            ) : (
              items.map((n) => {
                const body = (
                  <div
                    className={`flex gap-2.5 border-b border-line px-3.5 py-3 text-left transition-colors last:border-b-0 hover:bg-surface ${
                      !n.read ? "bg-surface/60" : ""
                    }`}
                  >
                    <span
                      className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                        !n.read ? "bg-teal" : "bg-transparent"
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-navy">{n.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-[12.5px] text-slate">{n.message}</p>
                      <p className="mt-1 text-[11px] text-slate/70">{timeAgo(n.createdAt)}</p>
                    </div>
                  </div>
                );

                return n.link ? (
                  <Link
                    key={n._id}
                    href={n.link}
                    role="menuitem"
                    onClick={() => {
                      setOpen(false);
                      if (!n.read) markRead(n._id);
                    }}
                    className="block w-full"
                  >
                    {body}
                  </Link>
                ) : (
                  <button
                    key={n._id}
                    type="button"
                    role="menuitem"
                    onClick={() => !n.read && markRead(n._id)}
                    className="block w-full"
                  >
                    {body}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

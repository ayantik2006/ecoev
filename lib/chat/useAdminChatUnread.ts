"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth/context";

const POLL_MS = 8000;

export function useAdminChatUnread() {
  const { firebaseUser, profile } = useAuth();
  const [unread, setUnread] = useState(0);

  const load = useCallback(async () => {
    if (!firebaseUser || profile?.role !== "hub_operator") return;
    const token = await firebaseUser.getIdToken();
    const res = await fetch("/api/chat/conversations", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const data = await res.json();
    const total = (data.conversations ?? []).reduce(
      (sum: number, c: { unreadByAdmin?: number }) => sum + (c.unreadByAdmin ?? 0),
      0
    );
    setUnread(total);
  }, [firebaseUser, profile]);

  useEffect(() => {
    if (profile?.role !== "hub_operator") return;
    load();
    const interval = setInterval(load, POLL_MS);
    return () => clearInterval(interval);
  }, [profile, load]);

  return unread;
}

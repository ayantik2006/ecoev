"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MessageCircle, Users as UsersIcon } from "lucide-react";
import { useAuth } from "@/lib/auth/context";
import { SearchInput } from "@/components/ui/SearchInput";

type Role = "buyer" | "seller" | "hub_operator";

interface UserRow {
  _id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string;
  createdAt: string;
}

const ROLE_TABS: { value: Role | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "buyer", label: "Buyers" },
  { value: "seller", label: "Sellers" },
  { value: "hub_operator", label: "Admin" },
];

const ROLE_LABEL: Record<Role, string> = {
  buyer: "Buyer",
  seller: "Seller",
  hub_operator: "Admin",
};

const ROLE_STYLES: Record<Role, string> = {
  buyer: "bg-[#E4F3F1] text-teal",
  seller: "bg-[#FDF3E3] text-amber",
  hub_operator: "bg-[#EDE7F6] text-[#5B3E96]",
};

export default function UsersPage() {
  const { firebaseUser } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState<Role | "all">("all");
  const [query, setQuery] = useState("");
  const [messagingId, setMessagingId] = useState<string | null>(null);

  async function handleMessage(userId: string) {
    if (!firebaseUser) return;
    setMessagingId(userId);
    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch("/api/chat/conversations/by-user", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ userId }),
      });
      if (res.ok) {
        const data = await res.json();
        router.push(`/dashboard/chat?conversationId=${data.conversation._id}`);
      }
    } finally {
      setMessagingId(null);
    }
  }

  useEffect(() => {
    if (!firebaseUser) return;
    firebaseUser.getIdToken().then((token) => {
      fetch("/api/users", { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load users");
          return res.json();
        })
        .then((data) => setUsers(data.users))
        .catch((err) => setError(err.message));
    });
  }, [firebaseUser]);

  const counts = useMemo(() => {
    const c: Record<Role, number> = { buyer: 0, seller: 0, hub_operator: 0 };
    users?.forEach((u) => {
      c[u.role] += 1;
    });
    return c;
  }, [users]);

  const filtered = useMemo(() => {
    if (!users) return null;
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (!q) return true;
      return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    });
  }, [users, roleFilter, query]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-[19px] text-navy">Users</h2>
          <p className="mt-1.5 text-[13.5px] text-slate">
            {users?.length ?? 0} accounts · {counts.buyer} buyers · {counts.seller} sellers ·{" "}
            {counts.hub_operator} admin
          </p>
        </div>
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search name or email…"
          className="w-64"
        />
      </div>

      <div className="mt-5 flex flex-wrap gap-1.5">
        {ROLE_TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setRoleFilter(t.value)}
            className={`rounded-full border px-3 py-1.5 text-[12.5px] font-semibold transition-colors ${
              roleFilter === t.value
                ? "border-teal bg-surface text-teal"
                : "border-line text-slate hover:border-teal/50 hover:text-navy"
            }`}
          >
            {t.label}
            {t.value !== "all" && <span className="ml-1 text-slate/70">{counts[t.value]}</span>}
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-6 rounded-lg bg-[#FBEAE7] p-3 text-[13px] text-[#9A3324]">{error}</p>
      )}

      {filtered === null && !error && (
        <div className="mt-12 flex items-center justify-center gap-2 py-16 text-slate">
          <Loader2 size={18} className="animate-spin" /> Loading users…
        </div>
      )}

      {filtered !== null && filtered.length === 0 && (
        <div className="mt-12 flex flex-col items-center gap-3 rounded-lg border border-dashed border-line py-20 text-center">
          <UsersIcon size={26} className="text-slate" />
          <p className="text-[14px] font-semibold text-navy">No users match</p>
        </div>
      )}

      {filtered && filtered.length > 0 && (
        <div className="mt-6 overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full min-w-[640px] text-left text-[13.5px]">
            <thead className="border-b border-line bg-surface text-[12px] uppercase tracking-wide text-slate">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u._id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3 font-semibold text-navy">{u.name}</td>
                  <td className="px-4 py-3 text-slate">{u.email}</td>
                  <td className="px-4 py-3 text-slate">{u.phone || "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-[4px] px-2 py-1 text-[11px] font-semibold ${ROLE_STYLES[u.role]}`}>
                      {ROLE_LABEL[u.role]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate">
                    {new Date(u.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                  <td className="px-4 py-3">
                    {u.role !== "hub_operator" && (
                      <button
                        type="button"
                        onClick={() => handleMessage(u._id)}
                        disabled={messagingId === u._id}
                        className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 text-[12px] font-semibold text-teal transition-colors hover:bg-surface disabled:opacity-50"
                      >
                        <MessageCircle size={13} />
                        Message
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

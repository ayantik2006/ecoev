"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth/context";
import { Button } from "@/components/ui/button";
import { useAdminChatUnread } from "@/lib/chat/useAdminChatUnread";

const TABS = [
  { href: "/dashboard", label: "Intake queue" },
  { href: "/dashboard/packs", label: "Listings" },
  { href: "/dashboard/orders", label: "Orders" },
  { href: "/dashboard/chat", label: "Messages" },
  { href: "/dashboard/users", label: "Users" },
];

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { profile, loading } = useAuth();
  const pathname = usePathname();
  const chatUnread = useAdminChatUnread();

  if (loading) {
    return <div className="px-6 py-24 text-center text-slate">Loading…</div>;
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center">
        <h1 className="font-display text-[20px] text-navy">Sign in required</h1>
        <Link href="/sign-in" className="mt-6 inline-block">
          <Button size="lg">Sign in</Button>
        </Link>
      </div>
    );
  }

  if (profile.role !== "hub_operator") {
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center">
        <h1 className="font-display text-[20px] text-navy">Admin access required</h1>
        <p className="mt-3 text-[15px] text-slate">
          Your account role is <span className="font-semibold capitalize">{profile.role.replace("_", " ")}</span>.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 pt-10 pb-12">
      <p className="eyebrow text-teal">Admin</p>

      <div className="no-scrollbar mt-4 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => {
          const active = t.href === "/dashboard" ? pathname === t.href : pathname?.startsWith(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              className={`relative shrink-0 px-3.5 py-2.5 text-[13.5px] font-semibold transition-colors ${
                active ? "text-teal" : "text-slate hover:text-navy"
              }`}
            >
              {t.label}
              {t.href === "/dashboard/chat" && chatUnread > 0 && (
                <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white align-middle">
                  {chatUnread > 9 ? "9+" : chatUnread}
                </span>
              )}
              {active && <span className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-teal" />}
            </Link>
          );
        })}
      </div>

      <div className="pt-7">{children}</div>
    </div>
  );
}

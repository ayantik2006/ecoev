"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, LogOut, Package, UserRound } from "lucide-react";
import { useAuth } from "@/lib/auth/context";

const ROLE_LABEL: Record<string, string> = {
  buyer: "Buyer",
  seller: "Seller",
  hub_operator: "Admin",
};

function Avatar({
  photoUrl,
  initial,
  size,
}: {
  photoUrl: string | null;
  initial: string;
  size: number;
}) {
  const [failed, setFailed] = useState(false);
  const px = `${size}px`;

  if (photoUrl && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photoUrl}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="shrink-0 rounded-full object-cover ring-1 ring-black/5"
        style={{ height: px, width: px }}
      />
    );
  }

  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-linear-to-br from-teal to-teal-dark font-semibold text-white ring-1 ring-black/5"
      style={{ height: px, width: px, fontSize: size * 0.42 }}
    >
      {initial}
    </span>
  );
}

export function UserMenu() {
  const { profile, firebaseUser, signOut } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  if (!profile) return null;

  const initial = profile.name?.charAt(0).toUpperCase() ?? "?";
  const photoUrl = profile.avatarUrl || firebaseUser?.photoURL || null;

  async function handleSignOut() {
    setOpen(false);
    await signOut();
    router.push("/");
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
        className="group flex items-center gap-1 rounded-full p-0.5 pr-1.5 transition-colors hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-teal/30"
      >
        <Avatar photoUrl={photoUrl} initial={initial} size={30} />
        <ChevronDown
          size={14}
          className={`text-slate transition-transform duration-200 group-hover:text-navy ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+8px)] w-56 overflow-hidden rounded-lg border border-line bg-white shadow-[0_16px_36px_-14px_rgba(1,79,92,0.35)]"
        >
          <div className="flex items-center gap-3 border-b border-line px-3.5 py-3.5">
            <Avatar photoUrl={photoUrl} initial={initial} size={38} />
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-semibold text-navy">{profile.name}</p>
              <p className="truncate text-[12px] text-slate">{profile.email}</p>
              <span className="mt-1.5 inline-block rounded-[4px] bg-surface px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-teal">
                {ROLE_LABEL[profile.role]}
              </span>
            </div>
          </div>

          <div className="py-1">
            <Link
              href="/profile"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-medium text-navy transition-colors hover:bg-surface"
            >
              <UserRound size={15} className="text-slate" /> View profile
            </Link>
            {profile.role === "buyer" && (
              <Link
                href="/orders"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-medium text-navy transition-colors hover:bg-surface"
              >
                <Package size={15} className="text-slate" /> My orders
              </Link>
            )}
          </div>

          <div className="border-t border-line py-1">
            <button
              type="button"
              role="menuitem"
              onClick={handleSignOut}
              className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-medium text-navy transition-colors hover:bg-surface"
            >
              <LogOut size={15} className="text-slate" /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

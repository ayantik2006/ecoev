"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShoppingCart, X } from "lucide-react";
import { useAuth } from "@/lib/auth/context";
import { useCart } from "@/lib/cart/context";
import { Button } from "@/components/ui/button";
import { UserMenu } from "@/components/layout/UserMenu";
import { NotificationBell } from "@/components/layout/NotificationBell";

const baseLinks = [
  { href: "/", label: "Home" },
  { href: "/marketplace", label: "Marketplace" },
  { href: "/health-score", label: "Health Score" },
];

export function Header() {
  const { profile, loading } = useAuth();
  const { count: cartCount } = useCart();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    ...baseLinks,
    ...(profile?.role === "buyer"
      ? [{ href: "/orders", label: "My Orders" }]
      : []),
    ...(profile?.role === "seller"
      ? [
          { href: "/sell", label: "Sell a Battery" },
          { href: "/sell/requests", label: "My Requests" },
        ]
      : []),
    ...(profile?.role === "hub_operator" ? [{ href: "/dashboard", label: "Admin" }] : []),
  ];

  function isActive(href: string) {
    if (href === "/" || href === "/sell") return pathname === href;
    return pathname?.startsWith(href);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-1.5" onClick={() => setMobileOpen(false)}>
          <Image src="/logo.png" alt="EcoEV" width={24} height={24} className="rounded-sm" />
          <span className="font-display text-[16px] font-semibold text-navy">EcoEV</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`text-[13px] font-semibold transition-colors ${
                isActive(l.href) ? "text-teal" : "text-navy hover:text-teal"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {profile?.role === "buyer" && (
            <Link
              href="/cart"
              aria-label="Cart"
              className="relative flex h-8 w-8 items-center justify-center rounded-md text-navy transition-colors hover:bg-surface"
            >
              <ShoppingCart size={17} />
              {cartCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-teal px-1 text-[10px] font-semibold text-white">
                  {cartCount}
                </span>
              )}
            </Link>
          )}
          {loading ? (
            <div className="h-8 w-24 animate-pulse rounded-md bg-surface-2" />
          ) : profile ? (
            <>
              <NotificationBell />
              <UserMenu />
            </>
          ) : (
            <Link href="/sign-in" className="hidden sm:block">
              <Button variant="primary" size="sm">Get started with Google</Button>
            </Link>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-line text-navy md:hidden"
          >
            {mobileOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-line bg-white px-6 py-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMobileOpen(false)}
                className={`rounded-md px-2 py-2 text-[14px] font-semibold transition-colors ${
                  isActive(l.href) ? "bg-surface text-teal" : "text-navy hover:bg-surface"
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          {!loading && !profile && (
            <div className="mt-3 border-t border-line pt-3 sm:hidden">
              <Link href="/sign-in" onClick={() => setMobileOpen(false)}>
                <Button variant="primary" size="sm" className="w-full justify-center">
                  Get started with Google
                </Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

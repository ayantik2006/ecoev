"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, Package, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth/context";
import { Button } from "@/components/ui/button";
import { formatInr } from "@/lib/utils";

type Status = "pending" | "confirmed" | "out_for_delivery" | "delivered" | "cancelled";

const STATUS_STYLES: Record<Status, string> = {
  pending: "bg-surface text-slate",
  confirmed: "bg-[#E4F3F1] text-teal",
  out_for_delivery: "bg-[#FDF3E3] text-amber",
  delivered: "bg-[#E5F8F2] text-mint",
  cancelled: "bg-[#FBEAE7] text-[#9A3324]",
};

interface MyOrder {
  _id: string;
  priceInr: number;
  status: Status;
  deliveryAddress: {
    line1: string;
    city: string;
    state: string;
    pincode: string;
  };
  batteryPackId: { _id: string; packId: string; hubLocation: string } | null;
  createdAt: string;
}

export default function OrdersPage() {
  const { profile, firebaseUser, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<MyOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!firebaseUser || profile?.role !== "buyer") return;
    firebaseUser.getIdToken().then((token) => {
      fetch("/api/purchase-requests", { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load your orders");
          return res.json();
        })
        .then((data) => setOrders(data.requests))
        .catch((err) => setError(err.message));
    });
  }, [firebaseUser, profile]);

  if (authLoading) {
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

  if (profile.role !== "buyer") {
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center">
        <h1 className="font-display text-[20px] text-navy">Buyer access required</h1>
        <p className="mt-3 text-[15px] text-slate">
          Your account role is <span className="font-semibold capitalize">{profile.role.replace("_", " ")}</span>.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-teal">Orders</p>
          <h1 className="mt-1.5 font-display text-[22px] leading-tight text-navy">My orders</h1>
        </div>
        <Link href="/marketplace">
          <Button variant="outline" size="sm">Continue shopping</Button>
        </Link>
      </div>

      {error && (
        <p className="mt-6 rounded-lg bg-[#FBEAE7] p-3 text-[13px] text-[#9A3324]">{error}</p>
      )}

      {orders === null && !error && (
        <div className="mt-12 flex items-center justify-center gap-2 py-16 text-slate">
          <Loader2 size={18} className="animate-spin" /> Loading your orders…
        </div>
      )}

      {orders !== null && orders.length === 0 && (
        <div className="mt-12 flex flex-col items-center gap-3 rounded-lg border border-dashed border-line py-20 text-center">
          <Package size={26} className="text-slate" />
          <p className="text-[14px] font-semibold text-navy">No orders yet</p>
          <Link href="/marketplace" className="mt-1">
            <Button size="sm">Browse the marketplace</Button>
          </Link>
        </div>
      )}

      {orders && orders.length > 0 && (
        <div className="mt-6 space-y-3">
          {orders.map((o) => (
            <div key={o._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white p-4">
              <div>
                {o.batteryPackId ? (
                  <Link
                    href={`/marketplace/${o.batteryPackId.packId}`}
                    className="flex items-center gap-1 text-[13.5px] font-semibold text-teal hover:underline"
                  >
                    {o.batteryPackId.packId} <ExternalLink size={12} />
                  </Link>
                ) : (
                  <p className="text-[13.5px] font-semibold text-navy">Pack unavailable</p>
                )}
                <p className="mt-0.5 text-[12px] text-slate">
                  Delivering to {o.deliveryAddress.city}, {o.deliveryAddress.state} –{" "}
                  {o.deliveryAddress.pincode} ·{" "}
                  {new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-display text-[16px] text-navy">{formatInr(o.priceInr)}</span>
                <span className={`rounded-[4px] px-2 py-1 text-[11px] font-semibold capitalize ${STATUS_STYLES[o.status]}`}>
                  {o.status.replace(/_/g, " ")}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

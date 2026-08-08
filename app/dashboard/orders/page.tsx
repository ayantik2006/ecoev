"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ClipboardList, ExternalLink, Loader2, MapPin } from "lucide-react";
import { useAuth } from "@/lib/auth/context";
import { Select } from "@/components/ui/input";
import { SearchInput } from "@/components/ui/SearchInput";
import { formatInr } from "@/lib/utils";

type Status = "pending" | "confirmed" | "out_for_delivery" | "delivered" | "cancelled";

const NEXT_STATUSES: Record<Status, Status[]> = {
  pending: ["pending", "confirmed", "cancelled"],
  confirmed: ["confirmed", "out_for_delivery", "cancelled"],
  out_for_delivery: ["out_for_delivery", "delivered", "cancelled"],
  delivered: ["delivered"],
  cancelled: ["cancelled"],
};

interface PurchaseRequestRow {
  _id: string;
  priceInr: number;
  paymentMethod: "cod";
  status: Status;
  deliveryAddress: {
    recipientName: string;
    phone: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
  };
  batteryPackId: { _id: string; packId: string; hubLocation: string } | null;
  buyerId: { _id: string; name: string; email: string; phone?: string } | null;
  createdAt: string;
}

export default function OrdersPage() {
  const { firebaseUser } = useAuth();
  const [rows, setRows] = useState<PurchaseRequestRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!firebaseUser) return;
    firebaseUser.getIdToken().then((token) => {
      fetch("/api/purchase-requests", { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load orders");
          return res.json();
        })
        .then((data) => setRows(data.requests))
        .catch((err) => setError(err.message));
    });
  }, [firebaseUser]);

  const filtered = useMemo(() => {
    if (!rows) return null;
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.batteryPackId?.packId.toLowerCase().includes(q) ||
        r.buyerId?.name.toLowerCase().includes(q) ||
        r.buyerId?.email.toLowerCase().includes(q) ||
        r.deliveryAddress.city.toLowerCase().includes(q) ||
        r.deliveryAddress.state.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
    );
  }, [rows, query]);

  async function updateStatus(id: string, status: Status) {
    if (!firebaseUser) return;
    setSavingId(id);
    setError(null);
    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch(`/api/purchase-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Failed to update order");
      setRows((prev) => prev?.map((r) => (r._id === id ? { ...r, ...data.request } : r)) ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update order");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-[19px] text-navy">Orders</h2>
          <p className="mt-1.5 max-w-2xl text-[13.5px] text-slate">
            Cash-on-delivery purchase requests from buyers. Confirming reserves the pack; cancelling
            releases it back onto the marketplace.
          </p>
        </div>
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search buyer, pack, city…"
          className="w-64"
        />
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-[#FBEAE7] p-3 text-[13px] text-[#9A3324]">{error}</p>
      )}

      {filtered === null && !error && (
        <div className="mt-12 flex items-center justify-center gap-2 py-16 text-slate">
          <Loader2 size={18} className="animate-spin" /> Loading orders…
        </div>
      )}

      {filtered !== null && filtered.length === 0 && (
        <div className="mt-12 flex flex-col items-center gap-3 rounded-lg border border-dashed border-line py-24 text-center">
          <ClipboardList size={28} className="text-slate" />
          <p className="text-[15px] font-semibold text-navy">
            {rows && rows.length > 0 ? "No orders match your search" : "No purchase requests yet"}
          </p>
        </div>
      )}

      {filtered && filtered.length > 0 && (
        <div className="mt-6 space-y-3">
          {filtered.map((r) => (
            <div key={r._id} className="rounded-lg border border-line bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  {r.batteryPackId ? (
                    <Link
                      href={`/marketplace/${r.batteryPackId.packId}`}
                      className="flex items-center gap-1 text-[13.5px] font-semibold text-teal hover:underline"
                    >
                      {r.batteryPackId.packId} <ExternalLink size={12} />
                    </Link>
                  ) : (
                    <p className="text-[13.5px] font-semibold text-navy">Pack unavailable</p>
                  )}
                  <p className="mt-1 text-[13px] text-slate">
                    {r.buyerId?.name ?? "Unknown buyer"} · {r.buyerId?.email}
                  </p>
                  <p className="mt-2 flex items-start gap-1.5 text-[12.5px] text-slate">
                    <MapPin size={13} className="mt-0.5 shrink-0" />
                    <span>
                      {r.deliveryAddress.recipientName}, {r.deliveryAddress.phone}
                      <br />
                      {r.deliveryAddress.line1}
                      {r.deliveryAddress.line2 ? `, ${r.deliveryAddress.line2}` : ""},{" "}
                      {r.deliveryAddress.city}, {r.deliveryAddress.state} – {r.deliveryAddress.pincode}
                    </span>
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2">
                  <p className="font-display text-[16px] text-navy">{formatInr(r.priceInr)}</p>
                  <span className="rounded-[4px] bg-surface px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate">
                    Cash on delivery
                  </span>
                  <Select
                    className="h-9 w-44 text-[13px]"
                    value={r.status}
                    disabled={savingId === r._id || NEXT_STATUSES[r.status].length <= 1}
                    onChange={(e) => updateStatus(r._id, e.target.value as Status)}
                  >
                    {NEXT_STATUSES[r.status].map((s) => (
                      <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
                    ))}
                  </Select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

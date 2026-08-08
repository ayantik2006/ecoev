"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ImageOff, ShoppingCart, Trash2, Truck } from "lucide-react";
import { useAuth } from "@/lib/auth/context";
import { useCart } from "@/lib/cart/context";
import { Button } from "@/components/ui/button";
import {
  DeliveryAddressFields,
  EMPTY_DELIVERY_ADDRESS,
  type DeliveryAddressValues,
} from "@/components/marketplace/DeliveryAddressFields";
import { formatInr } from "@/lib/utils";

export default function CartPage() {
  const { profile, firebaseUser, loading: authLoading } = useAuth();
  const { items, loading: cartLoading, removeItem, refresh } = useCart();
  const router = useRouter();

  const [address, setAddress] = useState<DeliveryAddressValues>({
    ...EMPTY_DELIVERY_ADDRESS,
    recipientName: profile?.name ?? "",
    phone: profile?.phone ?? "",
    line1: profile?.address ?? "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedItems, setFailedItems] = useState<{ packId: string; reason: string }[]>([]);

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

  const availableItems = items.filter((i) => i.batteryPackId && i.batteryPackId.status === "listed");
  const unavailableItems = items.filter((i) => !i.batteryPackId || i.batteryPackId.status !== "listed");
  const total = availableItems.reduce((sum, i) => sum + (i.batteryPackId?.priceInr ?? 0), 0);

  async function handleCheckout(e: FormEvent) {
    e.preventDefault();
    if (!firebaseUser || availableItems.length === 0) return;
    setSubmitting(true);
    setError(null);
    setFailedItems([]);
    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch("/api/cart/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ deliveryAddress: address }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok && !data.created?.length) {
        throw new Error(data.error ?? "Checkout failed");
      }
      await refresh();
      if (data.failed?.length) {
        setFailedItems(data.failed);
      }
      if (data.created?.length) {
        router.push("/orders");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <p className="eyebrow text-teal">Cart</p>
      <h1 className="mt-1.5 font-display text-[22px] text-navy">Your cart</h1>

      {cartLoading && items.length === 0 && (
        <p className="mt-8 text-[14px] text-slate">Loading your cart…</p>
      )}

      {!cartLoading && items.length === 0 && (
        <div className="mt-12 flex flex-col items-center gap-3 rounded-lg border border-dashed border-line py-24 text-center">
          <ShoppingCart size={28} className="text-slate" />
          <p className="text-[15px] font-semibold text-navy">Your cart is empty</p>
          <Link href="/marketplace" className="mt-1">
            <Button size="sm">Browse the marketplace</Button>
          </Link>
        </div>
      )}

      {items.length > 0 && (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-3">
            {failedItems.length > 0 && (
              <div className="rounded-md bg-[#FBEAE7] p-3 text-[12.5px] text-[#9A3324]">
                {failedItems.length} item{failedItems.length > 1 ? "s" : ""} couldn&apos;t be
                ordered and {failedItems.length > 1 ? "were" : "was"} removed from your cart:{" "}
                {failedItems.map((f) => `${f.packId} (${f.reason})`).join(", ")}
              </div>
            )}

            {availableItems.map((item) => {
              const pack = item.batteryPackId!;
              return (
                <div key={pack._id} className="flex items-center gap-4 rounded-lg border border-line bg-white p-3">
                  {pack.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={pack.imageUrl} alt={pack.packId} className="h-16 w-20 shrink-0 rounded-md object-cover" />
                  ) : (
                    <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-md border border-dashed border-line bg-surface text-slate">
                      <ImageOff size={16} strokeWidth={1.5} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-mono-brand text-[12px] text-slate">{pack.packId}</p>
                    <Link
                      href={`/marketplace/${pack.packId}`}
                      className="truncate text-[13.5px] font-semibold text-navy hover:text-teal"
                    >
                      {pack.capacityKwh} kWh {pack.chemistry} · Grade {pack.grade} · {pack.hubLocation}
                    </Link>
                  </div>
                  <span className="shrink-0 font-display text-[15px] text-navy">
                    {formatInr(pack.priceInr)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(pack._id)}
                    aria-label="Remove from cart"
                    className="shrink-0 text-slate hover:text-[#9A3324]"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              );
            })}

            {unavailableItems.map((item, idx) => (
              <div
                key={item.batteryPackId?._id ?? idx}
                className="flex items-center justify-between gap-4 rounded-lg border border-dashed border-line bg-surface p-3"
              >
                <p className="text-[13px] text-slate">
                  {item.batteryPackId?.packId ?? "A pack"} is no longer available and won&apos;t be
                  included at checkout.
                </p>
                <button
                  type="button"
                  onClick={() => item.batteryPackId && removeItem(item.batteryPackId._id)}
                  aria-label="Remove from cart"
                  className="shrink-0 text-slate hover:text-[#9A3324]"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>

          <div className="h-fit rounded-lg border border-line bg-white p-5">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <span className="text-[13.5px] text-slate">
                {availableItems.length} item{availableItems.length === 1 ? "" : "s"}
              </span>
              <span className="font-display text-[18px] text-navy">{formatInr(total)}</span>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-slate">
              <Truck size={14} /> Home delivery · Cash on delivery
            </p>

            <form onSubmit={handleCheckout} className="mt-4 space-y-4">
              <DeliveryAddressFields
                idPrefix="cart"
                value={address}
                onChange={(patch) => setAddress((prev) => ({ ...prev, ...patch }))}
              />

              {error && (
                <p className="rounded-md bg-[#FBEAE7] p-2.5 text-[12.5px] text-[#9A3324]">{error}</p>
              )}

              <Button
                type="submit"
                size="lg"
                className="w-full justify-center"
                disabled={submitting || availableItems.length === 0}
              >
                {submitting ? "Placing order…" : "Place order · Pay on delivery"}
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

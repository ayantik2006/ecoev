"use client";

import { useState, type FormEvent } from "react";
import { X, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DeliveryAddressFields,
  EMPTY_DELIVERY_ADDRESS,
  type DeliveryAddressValues,
} from "@/components/marketplace/DeliveryAddressFields";
import { formatInr } from "@/lib/utils";
import type { AppUser } from "@/lib/auth/context";

interface Props {
  batteryPackId: string;
  packLabel: string;
  priceInr: number;
  getToken: () => Promise<string>;
  profile: AppUser | null;
  onClose: () => void;
  onSubmitted: (request: unknown) => void;
}

export function PurchaseRequestDialog({
  batteryPackId,
  packLabel,
  priceInr,
  getToken,
  profile,
  onClose,
  onSubmitted,
}: Props) {
  const [address, setAddress] = useState<DeliveryAddressValues>({
    ...EMPTY_DELIVERY_ADDRESS,
    recipientName: profile?.name ?? "",
    phone: profile?.phone ?? "",
    line1: profile?.address ?? "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const token = await getToken();
      const res = await fetch("/api/purchase-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ batteryPackId, deliveryAddress: address }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Failed to submit purchase request");
      onSubmitted(data.request);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit purchase request");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 px-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-line bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[18px] text-navy">Confirm purchase</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-slate hover:text-navy">
            <X size={18} />
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-md bg-surface p-3">
          <p className="text-[13.5px] text-navy">{packLabel}</p>
          <p className="font-display text-[16px] text-navy">{formatInr(priceInr)}</p>
        </div>

        <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-slate">
          <Truck size={14} /> Home delivery · Cash on delivery
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <DeliveryAddressFields
            idPrefix="purchase"
            value={address}
            onChange={(patch) => setAddress((prev) => ({ ...prev, ...patch }))}
          />

          {error && (
            <p className="rounded-md bg-[#FBEAE7] p-2.5 text-[12.5px] text-[#9A3324]">{error}</p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" size="md" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="md" disabled={submitting}>
              {submitting ? "Placing order…" : "Place order · Pay on delivery"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

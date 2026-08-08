"use client";

import { useState } from "react";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AddToCartButton } from "@/components/marketplace/AddToCartButton";
import { PurchaseRequestDialog } from "@/components/marketplace/PurchaseRequestDialog";
import { useAuth } from "@/lib/auth/context";

interface Props {
  available: boolean;
  batteryPackId: string;
  packLabel: string;
  priceInr: number;
}

export function PurchaseButton({ available, batteryPackId, packLabel, priceInr }: Props) {
  const { firebaseUser, profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (submitted) {
    return (
      <Button size="lg" variant="secondary" disabled>
        Request submitted
      </Button>
    );
  }

  if (!available) {
    return (
      <Button size="lg" disabled>
        No longer available
      </Button>
    );
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
        <AddToCartButton batteryPackId={batteryPackId} variant="full" />
        <Button size="lg" onClick={() => setOpen(true)} disabled={!firebaseUser}>
          Buy now
        </Button>
      </div>
      {!firebaseUser && (
        <p className="flex max-w-56 items-start gap-1.5 text-right text-[12px] leading-[16px] text-slate">
          <Info size={13} className="mt-0.5 shrink-0" />
          Sign in as a buyer to purchase this pack.
        </p>
      )}
      {open && firebaseUser && (
        <PurchaseRequestDialog
          batteryPackId={batteryPackId}
          packLabel={packLabel}
          priceInr={priceInr}
          profile={profile}
          getToken={() => firebaseUser.getIdToken()}
          onClose={() => setOpen(false)}
          onSubmitted={() => {
            setOpen(false);
            setSubmitted(true);
          }}
        />
      )}
    </div>
  );
}

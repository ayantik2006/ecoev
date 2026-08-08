"use client";

import { useState, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, ShoppingCart } from "lucide-react";
import { useAuth } from "@/lib/auth/context";
import { useCart } from "@/lib/cart/context";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  batteryPackId: string;
  variant?: "icon" | "full";
  className?: string;
}

export function AddToCartButton({ batteryPackId, variant = "icon", className }: Props) {
  const { firebaseUser, profile } = useAuth();
  const { items, addItem } = useCart();
  const router = useRouter();
  const [pending, setPending] = useState(false);

  // Buy-back/hub-operator accounts have no shopping context; keep the control out of their way.
  if (profile && profile.role !== "buyer") return null;

  const inCart = items.some((i) => i.batteryPackId?._id === batteryPackId);

  async function handleClick(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!firebaseUser) {
      router.push("/sign-in");
      return;
    }
    if (inCart || pending) return;
    setPending(true);
    try {
      await addItem(batteryPackId);
    } catch {
      // Transient failures (e.g. pack sold out) just leave the button unchanged; the buyer can retry.
    } finally {
      setPending(false);
    }
  }

  if (variant === "full") {
    return (
      <Button
        type="button"
        variant="outline"
        size="lg"
        onClick={handleClick}
        disabled={pending || inCart}
        className={className}
      >
        {pending ? (
          <Loader2 size={15} className="animate-spin" />
        ) : inCart ? (
          <Check size={15} />
        ) : (
          <ShoppingCart size={15} />
        )}
        {inCart ? "In cart" : "Add to cart"}
      </Button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending || inCart}
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line bg-white text-slate transition-colors hover:border-teal hover:text-teal disabled:cursor-not-allowed",
        inCart && "border-teal text-teal",
        className
      )}
      aria-label={inCart ? "In cart" : "Add to cart"}
    >
      {pending ? (
        <Loader2 size={14} className="animate-spin" />
      ) : inCart ? (
        <Check size={14} />
      ) : (
        <ShoppingCart size={14} />
      )}
    </button>
  );
}

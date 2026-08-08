"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, IndianRupee, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth/context";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { calculateQuote, type VehicleType } from "@/lib/buyback";
import { formatInr } from "@/lib/utils";
import Link from "next/link";

export default function SellPage() {
  const { profile, firebaseUser, loading: authLoading } = useAuth();

  const [vehicleType, setVehicleType] = useState<VehicleType>("2W");
  const [estimatedAgeYears, setEstimatedAgeYears] = useState(3);
  const [estimatedCapacityPct, setEstimatedCapacityPct] = useState(70);
  const [city, setCity] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const quote = useMemo(
    () => calculateQuote(vehicleType, estimatedCapacityPct),
    [vehicleType, estimatedCapacityPct]
  );

  async function handleConfirm() {
    if (!firebaseUser) return;
    setSubmitting(true);
    setError(null);
    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch("/api/buyback", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ vehicleType, estimatedAgeYears, estimatedCapacityPct, city }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Failed to submit pickup request");
      }
      setConfirmed(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  if (authLoading) {
    return <div className="px-6 py-24 text-center text-slate">Loading…</div>;
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center">
        <h1 className="font-display text-[20px] text-navy">Sign in to get a buy-back quote</h1>
        <p className="mt-3 text-[15px] text-slate">
          You&apos;ll need a seller account to submit a pickup request.
        </p>
        <Link href="/sign-in" className="mt-6 inline-block">
          <Button size="lg">Sign in</Button>
        </Link>
      </div>
    );
  }

  if (profile.role !== "seller") {
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center">
        <h1 className="font-display text-[20px] text-navy">Seller access required</h1>
        <p className="mt-3 text-[15px] text-slate">
          Your account role is <span className="font-semibold capitalize">{profile.role.replace("_", " ")}</span>.
          Only seller accounts can request a buy-back quote.
        </p>
      </div>
    );
  }

  if (confirmed) {
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center">
        <CheckCircle2 size={40} className="mx-auto text-mint" />
        <h1 className="mt-4 font-display text-[20px] text-navy">Pickup request submitted</h1>
        <p className="mt-3 text-[15px] text-slate">
          Estimated payout of {formatInr(quote.estimatedTotalInr)} pending final grading at
          intake. A hub operator will confirm your pickup window.
        </p>
        <Link href="/sell/requests" className="mt-6 inline-block">
          <Button size="lg" variant="outline">View my requests</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <p className="eyebrow text-teal">Sell a battery</p>
      <h1 className="mt-2 font-display text-[22px] leading-tight text-navy">
        Get an instant buy-back estimate
      </h1>
      <p className="mt-2 text-[15px] text-slate">
        Self-reported details give you a floor estimate. Final payout is confirmed after the
        6-stage grading at intake.
      </p>

      <div className="mt-8 space-y-5 rounded-lg border border-line bg-white p-6">
        <div>
          <Label htmlFor="vehicleType">Vehicle type</Label>
          <Select id="vehicleType" value={vehicleType} onChange={(e) => setVehicleType(e.target.value as VehicleType)}>
            <option value="2W">Two-wheeler</option>
            <option value="3W">Three-wheeler</option>
            <option value="4W">Four-wheeler</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="age">Battery age (years)</Label>
          <Input
            id="age"
            type="number"
            min={0}
            max={15}
            value={estimatedAgeYears}
            onChange={(e) => {
              const n = Number(e.target.value);
              setEstimatedAgeYears(Number.isFinite(n) ? Math.min(15, Math.max(0, n)) : 0);
            }}
          />
        </div>
        <div>
          <Label htmlFor="capacity">Estimated capacity remaining (%)</Label>
          <Input
            id="capacity"
            type="number"
            min={0}
            max={100}
            value={estimatedCapacityPct}
            onChange={(e) => {
              const n = Number(e.target.value);
              setEstimatedCapacityPct(Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0);
            }}
          />
        </div>
        <div>
          <Label htmlFor="city">City</Label>
          <Input id="city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Bengaluru" />
        </div>
      </div>

      <div className="mt-6 rounded-lg bg-surface p-6">
        <p className="eyebrow text-teal">Estimated payout</p>
        <p className="mt-2 flex items-center font-display text-[28px] text-navy">
          <IndianRupee size={28} className="mr-1" />{quote.estimatedTotalInr.toLocaleString("en-IN")}
        </p>
        <div className="mt-3 flex justify-between text-[13px] text-slate">
          <span>Scrap floor</span><span>{formatInr(quote.scrapFloorInr)}</span>
        </div>
        <div className="flex justify-between text-[13px] text-slate">
          <span>Capacity premium</span><span>{formatInr(quote.capacityPremiumInr)}</span>
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-[#FBEAE7] p-3 text-[13px] text-[#9A3324]">{error}</p>
      )}

      <Button size="lg" className="mt-6 w-full" disabled={!city.trim() || submitting} onClick={handleConfirm}>
        {submitting ? <><Loader2 size={18} className="animate-spin" /> Submitting…</> : "Confirm pickup request"}
      </Button>
    </div>
  );
}

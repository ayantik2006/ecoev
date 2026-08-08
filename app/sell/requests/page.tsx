"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardList, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth/context";
import { Button } from "@/components/ui/button";
import { formatInr } from "@/lib/utils";
import type { Grade } from "@/lib/grading";

interface MyRequest {
  _id: string;
  vehicleType: "2W" | "3W" | "4W";
  city: string;
  estimatedAgeYears: number;
  estimatedCapacityPct: number;
  estimatedTotalInr: number;
  status: "pending" | "quoted" | "pickup_scheduled" | "graded";
  assignedGrade?: Grade;
  createdAt: string;
}

const STATUS_STYLES: Record<MyRequest["status"], string> = {
  pending: "bg-surface text-slate",
  quoted: "bg-[#FDF3E3] text-amber",
  pickup_scheduled: "bg-[#E4F3F1] text-teal",
  graded: "bg-[#E5F8F2] text-mint",
};

export default function MyRequestsPage() {
  const { profile, firebaseUser, loading: authLoading } = useAuth();
  const [requests, setRequests] = useState<MyRequest[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!firebaseUser || profile?.role !== "seller") return;
    firebaseUser.getIdToken().then((token) => {
      fetch("/api/buyback", { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load your requests");
          return res.json();
        })
        .then((data) => setRequests(data.requests))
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

  if (profile.role !== "seller") {
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center">
        <h1 className="font-display text-[20px] text-navy">Seller access required</h1>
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
          <p className="eyebrow text-teal">Sell a battery</p>
          <h1 className="mt-1.5 font-display text-[22px] leading-tight text-navy">My pickup requests</h1>
        </div>
        <Link href="/sell">
          <Button variant="outline" size="sm">New request</Button>
        </Link>
      </div>

      {error && (
        <p className="mt-6 rounded-lg bg-[#FBEAE7] p-3 text-[13px] text-[#9A3324]">{error}</p>
      )}

      {requests === null && !error && (
        <div className="mt-12 flex items-center justify-center gap-2 py-16 text-slate">
          <Loader2 size={18} className="animate-spin" /> Loading your requests…
        </div>
      )}

      {requests !== null && requests.length === 0 && (
        <div className="mt-12 flex flex-col items-center gap-3 rounded-lg border border-dashed border-line py-20 text-center">
          <ClipboardList size={26} className="text-slate" />
          <p className="text-[14px] font-semibold text-navy">No pickup requests yet</p>
          <Link href="/sell" className="mt-1">
            <Button size="sm">Get a buy-back quote</Button>
          </Link>
        </div>
      )}

      {requests && requests.length > 0 && (
        <div className="mt-6 space-y-3">
          {requests.map((r) => (
            <div key={r._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white p-4">
              <div>
                <p className="text-[13.5px] font-semibold text-navy">
                  {r.vehicleType} battery · {r.city}
                </p>
                <p className="mt-0.5 text-[12px] text-slate">
                  {r.estimatedAgeYears} yrs old · {r.estimatedCapacityPct}% est. capacity ·{" "}
                  {new Date(r.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-display text-[16px] text-navy">{formatInr(r.estimatedTotalInr)}</span>
                {r.assignedGrade && (
                  <span className="rounded-[4px] bg-surface px-1.5 py-0.5 font-mono-brand text-[11px] font-semibold text-teal">
                    Grade {r.assignedGrade}
                  </span>
                )}
                <span className={`rounded-[4px] px-2 py-1 text-[11px] font-semibold capitalize ${STATUS_STYLES[r.status]}`}>
                  {r.status.replace("_", " ")}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

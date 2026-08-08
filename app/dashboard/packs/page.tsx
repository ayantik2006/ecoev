"use client";

import { useEffect, useMemo, useState } from "react";
import { ImageOff, Loader2, PackageSearch, Pencil } from "lucide-react";
import { useAuth } from "@/lib/auth/context";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/SearchInput";
import { formatInr } from "@/lib/utils";
import { EditPackModal, type EditablePack } from "@/components/dashboard/EditPackModal";

export default function ManageListingsPage() {
  const { firebaseUser } = useAuth();
  const [packs, setPacks] = useState<EditablePack[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<EditablePack | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!firebaseUser) return;
    firebaseUser.getIdToken().then((token) => {
      fetch("/api/battery-packs?all=true", { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load listings");
          return res.json();
        })
        .then((data) => setPacks(data.packs))
        .catch((err) => setError(err.message));
    });
  }, [firebaseUser]);

  const filtered = useMemo(() => {
    if (!packs) return null;
    const q = query.trim().toLowerCase();
    if (!q) return packs;
    return packs.filter(
      (p) =>
        p.packId.toLowerCase().includes(q) ||
        p.chemistry.toLowerCase().includes(q) ||
        p.hubLocation.toLowerCase().includes(q) ||
        p.status.toLowerCase().includes(q)
    );
  }, [packs, query]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-[19px] text-navy">Listings</h2>
          <p className="mt-1.5 text-[13px] text-slate">
            Edit specs, price, and photo for any pack — including ones already listed.
          </p>
        </div>
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search pack, chemistry, hub…"
          className="w-64"
        />
      </div>

      {error && (
        <p className="mt-6 rounded-lg bg-[#FBEAE7] p-3 text-[13px] text-[#9A3324]">{error}</p>
      )}

      {filtered === null && !error && (
        <div className="mt-12 flex items-center justify-center gap-2 py-16 text-slate">
          <Loader2 size={18} className="animate-spin" /> Loading listings…
        </div>
      )}

      {filtered !== null && filtered.length === 0 && (
        <div className="mt-12 flex flex-col items-center gap-3 rounded-lg border border-dashed border-line py-20 text-center">
          <PackageSearch size={26} className="text-slate" />
          <p className="text-[14px] font-semibold text-navy">
            {packs && packs.length > 0 ? "No listings match your search" : "No packs yet"}
          </p>
          {packs && packs.length === 0 && (
            <p className="text-[12px] text-slate">List a graded pickup request from the intake queue first.</p>
          )}
        </div>
      )}

      {filtered && filtered.length > 0 && (
        <div className="mt-6 space-y-3">
          {filtered.map((p) => (
            <div key={p.packId} className="flex items-center gap-4 rounded-lg border border-line bg-white p-3">
              {p.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.imageUrl} alt={p.packId} className="h-16 w-20 shrink-0 rounded-md object-cover" />
              ) : (
                <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-md border border-dashed border-line bg-surface text-slate">
                  <ImageOff size={16} strokeWidth={1.5} />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-mono-brand text-[12px] text-slate">{p.packId}</p>
                <p className="truncate text-[13.5px] font-semibold text-navy">
                  {p.capacityKwh} kWh {p.chemistry} · Grade {p.grade} · {p.hubLocation}
                </p>
              </div>
              <span className="hidden shrink-0 font-display text-[15px] text-navy sm:block">
                {formatInr(p.priceInr)}
              </span>
              <span className="shrink-0 rounded-[4px] bg-surface px-2 py-1 text-[11px] font-semibold capitalize text-slate">
                {p.status.replace("_", " ")}
              </span>
              <Button size="sm" variant="outline" onClick={() => setEditing(p)}>
                <Pencil size={13} /> Edit
              </Button>
            </div>
          ))}
        </div>
      )}

      {editing && firebaseUser && (
        <EditPackModal
          pack={editing}
          getToken={() => firebaseUser.getIdToken()}
          onClose={() => setEditing(null)}
          onSaved={(updated) => {
            setPacks((prev) => prev?.map((p) => (p.packId === updated.packId ? updated : p)) ?? null);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

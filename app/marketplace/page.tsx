"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, PackageSearch } from "lucide-react";
import { CertificateCard, type CertificateCardProps } from "@/components/certificate/CertificateCard";
import { Select, Label } from "@/components/ui/input";
import type { Grade } from "@/lib/grading";

type Pack = CertificateCardProps;

export default function MarketplacePage() {
  const [packs, setPacks] = useState<Pack[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [grade, setGrade] = useState<Grade | "">("");
  const [chemistry, setChemistry] = useState<"" | "LFP" | "NMC">("");
  const [sort, setSort] = useState<"price-asc" | "price-desc" | "newest">("newest");

  useEffect(() => {
    const params = new URLSearchParams();
    if (grade) params.set("grade", grade);
    if (chemistry) params.set("chemistry", chemistry);

    setPacks(null);
    setError(null);

    fetch(`/api/battery-packs?${params.toString()}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load marketplace listings");
        return res.json();
      })
      .then((data) => setPacks(data.packs))
      .catch((err) => setError(err.message));
  }, [grade, chemistry]);

  const sorted = useMemo(() => {
    if (!packs) return null;
    const copy = [...packs];
    if (sort === "price-asc") copy.sort((a, b) => a.priceInr - b.priceInr);
    if (sort === "price-desc") copy.sort((a, b) => b.priceInr - a.priceInr);
    return copy;
  }, [packs, sort]);

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-6">
        <div>
          <p className="eyebrow text-teal">Marketplace</p>
          <h1 className="mt-1.5 font-display text-[24px] leading-[30px] text-navy">
            Certified second-life packs
          </h1>
          <p className="mt-1 text-[13px] text-slate">
            Graded under the Health Score protocol. Backed by warranty.
          </p>
        </div>

        <div className="flex flex-wrap gap-4">
          <div className="w-40">
            <Label htmlFor="f-grade">Grade</Label>
            <Select id="f-grade" value={grade} onChange={(e) => setGrade(e.target.value as Grade | "")}>
              <option value="">All grades</option>
              <option value="A">Grade A</option>
              <option value="B">Grade B</option>
              <option value="C">Grade C</option>
              <option value="Scrap">Scrap</option>
            </Select>
          </div>
          <div className="w-40">
            <Label htmlFor="f-chem">Chemistry</Label>
            <Select id="f-chem" value={chemistry} onChange={(e) => setChemistry(e.target.value as "" | "LFP" | "NMC")}>
              <option value="">All chemistries</option>
              <option value="LFP">LFP</option>
              <option value="NMC">NMC</option>
            </Select>
          </div>
          <div className="w-44">
            <Label htmlFor="f-sort">Sort by</Label>
            <Select id="f-sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
              <option value="newest">Newest certified</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </Select>
          </div>
        </div>
      </div>

      <div className="mt-10">
        {error && (
          <p className="rounded-lg bg-[#FBEAE7] p-4 text-[14px] text-[#9A3324]">{error}</p>
        )}

        {!error && sorted === null && (
          <div className="flex items-center justify-center gap-2 py-24 text-slate">
            <Loader2 size={18} className="animate-spin" /> Loading certified listings…
          </div>
        )}

        {sorted !== null && sorted.length === 0 && (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-line py-24 text-center">
            <PackageSearch size={28} className="text-slate" />
            <p className="text-[15px] font-semibold text-navy">No packs match these filters</p>
            <p className="text-[13px] text-slate">Try widening your grade or chemistry filter.</p>
          </div>
        )}

        {sorted && sorted.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.map((p) => (
              <CertificateCard key={p._id} {...p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

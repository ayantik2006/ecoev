"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import type { Grade } from "@/lib/grading";

interface Props {
  requestId: string;
  vehicleType: "2W" | "3W" | "4W";
  assignedGrade: Grade;
  estimatedCapacityPct: number;
  city: string;
  getToken: () => Promise<string>;
  onClose: () => void;
  onListed: (pack: { packId: string }, request: unknown) => void;
}

const DEFAULT_CAPACITY_BY_VEHICLE: Record<Props["vehicleType"], number> = {
  "2W": 3.2,
  "3W": 6.0,
  "4W": 32.0,
};

export function ListPackModal({
  requestId,
  vehicleType,
  assignedGrade,
  estimatedCapacityPct,
  city,
  getToken,
  onClose,
  onListed,
}: Props) {
  const originalDefault = DEFAULT_CAPACITY_BY_VEHICLE[vehicleType];
  const [chemistry, setChemistry] = useState<"LFP" | "NMC">("LFP");
  const [originalCapacityKwh, setOriginalCapacityKwh] = useState(originalDefault);
  const [capacityKwh, setCapacityKwh] = useState(
    Math.round(originalDefault * (estimatedCapacityPct / 100) * 10) / 10
  );
  const [recommendedUse, setRecommendedUse] = useState(
    assignedGrade === "A"
      ? "Solar / telecom backup storage"
      : assignedGrade === "B"
      ? "Home & commercial backup storage"
      : assignedGrade === "C"
      ? "Low-cycle stationary storage, streetlights"
      : "Material recovery & recycling"
  );
  const [warrantyMonths, setWarrantyMonths] = useState(
    assignedGrade === "A" ? 24 : assignedGrade === "B" ? 18 : assignedGrade === "C" ? 12 : 0
  );
  const [warrantyCycles, setWarrantyCycles] = useState(
    assignedGrade === "A" ? 1300 : assignedGrade === "B" ? 900 : assignedGrade === "C" ? 500 : 0
  );
  const [priceInr, setPriceInr] = useState(0);
  const [originalOwnerType, setOriginalOwnerType] = useState<
    "individual" | "fleet" | "OEM take-back"
  >("individual");
  const [hubLocation, setHubLocation] = useState(`${city} Hub`);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const token = await getToken();
      const res = await fetch(`/api/buyback/${requestId}/list`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          chemistry,
          capacityKwh,
          originalCapacityKwh,
          recommendedUse,
          warrantyMonths,
          warrantyCycles,
          priceInr,
          originalOwnerType,
          hubLocation,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Failed to list pack");
      onListed(data.pack, data.request);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to list pack");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 px-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-line bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[18px] text-navy">List pack for sale</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-slate hover:text-navy">
            <X size={18} />
          </button>
        </div>
        <p className="mt-1 text-[12.5px] text-slate">
          Confirmed Grade {assignedGrade} pack from {vehicleType} intake. Fill in the measured
          specs to publish it to the marketplace.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="chemistry">Chemistry</Label>
              <Select id="chemistry" value={chemistry} onChange={(e) => setChemistry(e.target.value as "LFP" | "NMC")}>
                <option value="LFP">LFP</option>
                <option value="NMC">NMC</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="ownerType">Original owner</Label>
              <Select
                id="ownerType"
                value={originalOwnerType}
                onChange={(e) => setOriginalOwnerType(e.target.value as typeof originalOwnerType)}
              >
                <option value="individual">Individual</option>
                <option value="fleet">Fleet</option>
                <option value="OEM take-back">OEM take-back</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="origCap">Original capacity (kWh)</Label>
              <Input
                id="origCap"
                type="number"
                step="0.1"
                min={0.1}
                value={originalCapacityKwh}
                onChange={(e) => setOriginalCapacityKwh(Number(e.target.value))}
              />
            </div>
            <div>
              <Label htmlFor="measuredCap">Measured capacity (kWh)</Label>
              <Input
                id="measuredCap"
                type="number"
                step="0.1"
                min={0.1}
                value={capacityKwh}
                onChange={(e) => setCapacityKwh(Number(e.target.value))}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="use">Recommended use</Label>
            <Input id="use" value={recommendedUse} onChange={(e) => setRecommendedUse(e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="warMonths">Warranty (months)</Label>
              <Input id="warMonths" type="number" min={0} value={warrantyMonths} onChange={(e) => setWarrantyMonths(Number(e.target.value))} />
            </div>
            <div>
              <Label htmlFor="warCycles">Warranty (cycles)</Label>
              <Input id="warCycles" type="number" min={0} value={warrantyCycles} onChange={(e) => setWarrantyCycles(Number(e.target.value))} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="price">Listing price (₹)</Label>
              <Input id="price" type="number" min={1} value={priceInr} onChange={(e) => setPriceInr(Number(e.target.value))} />
            </div>
            <div>
              <Label htmlFor="hub">Hub location</Label>
              <Input id="hub" value={hubLocation} onChange={(e) => setHubLocation(e.target.value)} />
            </div>
          </div>

          {error && (
            <p className="rounded-md bg-[#FBEAE7] p-2.5 text-[12.5px] text-[#9A3324]">{error}</p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" size="md" onClick={onClose}>Cancel</Button>
            <Button type="submit" size="md" disabled={submitting || priceInr <= 0}>
              {submitting ? "Publishing…" : "Publish listing"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

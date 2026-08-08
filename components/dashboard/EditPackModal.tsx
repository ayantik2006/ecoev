"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ImageOff, Loader2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { useImageUpload } from "@/lib/hooks/useImageUpload";
import type { Grade } from "@/lib/grading";

export interface EditablePack {
  packId: string;
  chemistry: "LFP" | "NMC";
  capacityKwh: number;
  originalCapacityKwh: number;
  grade: Grade;
  recommendedUse: string;
  warrantyMonths: number;
  warrantyCycles: number;
  priceInr: number;
  originalOwnerType: "individual" | "fleet" | "OEM take-back";
  hubLocation: string;
  imageUrl?: string;
  status: "listed" | "sold" | "in_grading";
}

interface Props {
  pack: EditablePack;
  getToken: () => Promise<string>;
  onClose: () => void;
  onSaved: (pack: EditablePack) => void;
}

export function EditPackModal({ pack, getToken, onClose, onSaved }: Props) {
  const [form, setForm] = useState({ ...pack });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { upload, uploading, error: uploadError } = useImageUpload(getToken);

  function set<K extends keyof EditablePack>(key: K, value: EditablePack[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const url = await upload(file, "battery-packs").catch(() => null);
    if (url) set("imageUrl", url);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const token = await getToken();
      const res = await fetch(`/api/battery-packs/${pack.packId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          chemistry: form.chemistry,
          capacityKwh: form.capacityKwh,
          originalCapacityKwh: form.originalCapacityKwh,
          grade: form.grade,
          recommendedUse: form.recommendedUse,
          warrantyMonths: form.warrantyMonths,
          warrantyCycles: form.warrantyCycles,
          priceInr: form.priceInr,
          originalOwnerType: form.originalOwnerType,
          hubLocation: form.hubLocation,
          imageUrl: form.imageUrl,
          status: form.status,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Failed to save changes");
      onSaved({ ...form });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save changes");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 px-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-line bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[18px] text-navy">Edit listing</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-slate hover:text-navy">
            <X size={18} />
          </button>
        </div>
        <p className="mt-1 font-mono-brand text-[12px] text-slate">{pack.packId}</p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <Label>Photo</Label>
            <div className="flex items-center gap-3">
              <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-md border border-line bg-surface">
                {form.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.imageUrl} alt="Preview" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-slate">
                    <ImageOff size={18} strokeWidth={1.5} />
                  </div>
                )}
                {uploading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/70">
                    <Loader2 size={18} className="animate-spin text-teal" />
                  </div>
                )}
              </div>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoChange}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                >
                  <Upload size={14} /> {form.imageUrl ? "Replace photo" : "Upload photo"}
                </Button>
                {uploadError && <p className="mt-1.5 text-[12px] text-[#9A3324]">{uploadError}</p>}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="chemistry">Chemistry</Label>
              <Select id="chemistry" value={form.chemistry} onChange={(e) => set("chemistry", e.target.value as EditablePack["chemistry"])}>
                <option value="LFP">LFP</option>
                <option value="NMC">NMC</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="grade">Grade</Label>
              <Select id="grade" value={form.grade} onChange={(e) => set("grade", e.target.value as Grade)}>
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
                <option value="Scrap">Scrap</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="origCap">Original capacity (kWh)</Label>
              <Input id="origCap" type="number" step="0.1" min={0.1} value={form.originalCapacityKwh} onChange={(e) => set("originalCapacityKwh", Number(e.target.value))} />
            </div>
            <div>
              <Label htmlFor="cap">Measured capacity (kWh)</Label>
              <Input id="cap" type="number" step="0.1" min={0.1} value={form.capacityKwh} onChange={(e) => set("capacityKwh", Number(e.target.value))} />
            </div>
          </div>

          <div>
            <Label htmlFor="use">Recommended use</Label>
            <Input id="use" value={form.recommendedUse} onChange={(e) => set("recommendedUse", e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="warMonths">Warranty (months)</Label>
              <Input id="warMonths" type="number" min={0} value={form.warrantyMonths} onChange={(e) => set("warrantyMonths", Number(e.target.value))} />
            </div>
            <div>
              <Label htmlFor="warCycles">Warranty (cycles)</Label>
              <Input id="warCycles" type="number" min={0} value={form.warrantyCycles} onChange={(e) => set("warrantyCycles", Number(e.target.value))} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="price">Price (₹)</Label>
              <Input id="price" type="number" min={1} value={form.priceInr} onChange={(e) => set("priceInr", Number(e.target.value))} />
            </div>
            <div>
              <Label htmlFor="hub">Hub location</Label>
              <Input id="hub" value={form.hubLocation} onChange={(e) => set("hubLocation", e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="ownerType">Original owner</Label>
              <Select id="ownerType" value={form.originalOwnerType} onChange={(e) => set("originalOwnerType", e.target.value as EditablePack["originalOwnerType"])}>
                <option value="individual">Individual</option>
                <option value="fleet">Fleet</option>
                <option value="OEM take-back">OEM take-back</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="status">Status</Label>
              <Select id="status" value={form.status} onChange={(e) => set("status", e.target.value as EditablePack["status"])}>
                <option value="listed">Listed</option>
                <option value="sold">Sold</option>
                <option value="in_grading">In grading</option>
              </Select>
            </div>
          </div>

          {error && (
            <p className="rounded-md bg-[#FBEAE7] p-2.5 text-[12.5px] text-[#9A3324]">{error}</p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" size="md" onClick={onClose}>Cancel</Button>
            <Button type="submit" size="md" disabled={submitting || uploading}>
              {submitting ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

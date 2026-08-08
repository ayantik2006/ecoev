"use client";

import { useEffect, useMemo, useState } from "react";
import { ClipboardList, Loader2, ExternalLink, Download, MapPin, Sparkles } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/lib/auth/context";
import { Select } from "@/components/ui/input";
import { SearchInput } from "@/components/ui/SearchInput";
import { ListPackModal } from "@/components/dashboard/ListPackModal";
import { AiGradeModal } from "@/components/dashboard/AiGradeModal";
import { formatInr } from "@/lib/utils";
import type { Grade } from "@/lib/grading";

interface BuyBackRequestRow {
  _id: string;
  vehicleType: "2W" | "3W" | "4W";
  city: string;
  estimatedAgeYears: number;
  estimatedCapacityPct: number;
  estimatedTotalInr: number;
  status: "pending" | "quoted" | "pickup_scheduled" | "graded";
  assignedGrade?: Grade;
  telemetry?: Record<string, number>;
  aiSuggestion?: { grade: Grade; confidence: number; generatedAt: string };
  batteryPackId?: { _id: string; packId: string } | null;
  createdAt: string;
}

const STATUS_OPTIONS: BuyBackRequestRow["status"][] = [
  "pending",
  "quoted",
  "pickup_scheduled",
  "graded",
];

function StatusSelect({
  row,
  disabled,
  onChange,
  className,
}: {
  row: BuyBackRequestRow;
  disabled: boolean;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <Select
      className={className ?? "h-9 w-full text-[13px]"}
      value={row.status}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    >
      {STATUS_OPTIONS.map((s) => (
        <option key={s} value={s}>{s.replace("_", " ")}</option>
      ))}
    </Select>
  );
}

function GradeSelect({
  row,
  disabled,
  onChange,
  className,
}: {
  row: BuyBackRequestRow;
  disabled: boolean;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <Select
      className={className ?? "h-9 w-full text-[13px]"}
      value={row.assignedGrade ?? ""}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">—</option>
      <option value="A">A</option>
      <option value="B">B</option>
      <option value="C">C</option>
      <option value="Scrap">Scrap</option>
    </Select>
  );
}

function GradeCell({
  row,
  disabled,
  onChange,
  onOpenAi,
  className,
}: {
  row: BuyBackRequestRow;
  disabled: boolean;
  onChange: (value: string) => void;
  onOpenAi: () => void;
  className?: string;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <GradeSelect row={row} disabled={disabled} onChange={onChange} className={className} />
      <button
        type="button"
        onClick={onOpenAi}
        disabled={disabled}
        title={
          row.aiSuggestion
            ? `AI last suggested Grade ${row.aiSuggestion.grade} (${Math.round(row.aiSuggestion.confidence * 100)}%)`
            : "Suggest grade with AI"
        }
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line text-slate transition-colors hover:border-teal hover:text-teal disabled:opacity-50"
      >
        <Sparkles size={14} />
      </button>
    </div>
  );
}

function MarketplaceCell({
  row,
  onList,
}: {
  row: BuyBackRequestRow;
  onList: () => void;
}) {
  if (row.batteryPackId) {
    return (
      <div className="flex items-center gap-1.5">
        <Link
          href={`/marketplace/${row.batteryPackId.packId}`}
          className="flex items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 py-[0.54rem] font-mono-brand text-[12px] font-semibold text-teal transition-colors hover:border-teal"
        >
          {row.batteryPackId.packId}
          <ExternalLink size={11} className="text-slate" />
        </Link>
        <a
          href={`/api/marketplace/${row.batteryPackId.packId}/certificate`}
          download={`${row.batteryPackId.packId}-certificate.pdf`}
          title="Download watermarked certificate PDF"
          aria-label="Download watermarked certificate PDF"
          className="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-md border border-line text-slate transition-colors hover:border-teal hover:text-teal"
        >
          <Download size={14} />
        </a>
      </div>
    );
  }
  if (row.status === "graded" && row.assignedGrade) {
    return (
      <button
        type="button"
        onClick={onList}
        className="rounded-md border border-line px-2.5 py-1.5 text-[12.5px] font-semibold text-navy transition-colors hover:border-teal hover:text-teal"
      >
        List for sale
      </button>
    );
  }
  return <span className="text-[13px] text-slate">—</span>;
}

export default function DashboardPage() {
  const { firebaseUser } = useAuth();
  const [rows, setRows] = useState<BuyBackRequestRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [listingRow, setListingRow] = useState<BuyBackRequestRow | null>(null);
  const [aiGradingRow, setAiGradingRow] = useState<BuyBackRequestRow | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!firebaseUser) return;
    firebaseUser.getIdToken().then((token) => {
      fetch("/api/buyback", { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load intake queue");
          return res.json();
        })
        .then((data) => setRows(data.requests))
        .catch((err) => setError(err.message));
    });
  }, [firebaseUser]);

  const filtered = useMemo(() => {
    if (!rows) return null;
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.vehicleType.toLowerCase().includes(q) ||
        r.city.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q) ||
        r.batteryPackId?.packId.toLowerCase().includes(q)
    );
  }, [rows, query]);

  async function updateRow(id: string, patch: { status?: string; assignedGrade?: string }) {
    if (!firebaseUser) return;
    setSavingId(id);
    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch(`/api/buyback/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error("Failed to update request");
      const data = await res.json();
      setRows((prev) => prev?.map((r) => (r._id === id ? { ...r, ...data.request } : r)) ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-[19px] text-navy">Intake queue</h2>
          <p className="mt-1.5 max-w-2xl text-[13.5px] text-slate">
            Update status and assign a grade as packs move through intake and grading. Once a
            pack is graded, publish it to the marketplace when it&apos;s physically ready for sale.
          </p>
        </div>
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search vehicle, city, pack…"
          className="w-64"
        />
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-[#FBEAE7] p-3 text-[13px] text-[#9A3324]">{error}</p>
      )}

      {filtered === null && !error && (
        <div className="mt-12 flex items-center justify-center gap-2 py-16 text-slate">
          <Loader2 size={18} className="animate-spin" /> Loading queue…
        </div>
      )}

      {filtered !== null && filtered.length === 0 && (
        <div className="mt-12 flex flex-col items-center gap-3 rounded-lg border border-dashed border-line py-24 text-center">
          <ClipboardList size={28} className="text-slate" />
          <p className="text-[15px] font-semibold text-navy">
            {rows && rows.length > 0 ? "No requests match your search" : "No pickup requests yet"}
          </p>
        </div>
      )}

      {filtered && filtered.length > 0 && (
        <>
          {/* Table — md and up */}
          <div className="mt-6 hidden overflow-x-auto rounded-lg border border-line bg-white md:block">
            <table className="w-full text-left text-[14px]">
              <thead className="border-b border-line bg-surface text-[12px] uppercase tracking-wide text-slate">
                <tr>
                  <th className="px-4 py-3">Vehicle</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Age</th>
                  <th className="px-4 py-3">Est. capacity</th>
                  <th className="px-4 py-3">Est. payout</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Assigned grade</th>
                  <th className="px-4 py-3">Marketplace</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r._id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3 font-semibold text-navy">{r.vehicleType}</td>
                    <td className="px-4 py-3 text-slate">{r.city}</td>
                    <td className="px-4 py-3 text-slate">{r.estimatedAgeYears} yrs</td>
                    <td className="px-4 py-3 text-slate">{r.estimatedCapacityPct}%</td>
                    <td className="px-4 py-3 text-navy">{formatInr(r.estimatedTotalInr)}</td>
                    <td className="px-4 py-3">
                      <StatusSelect
                        row={r}
                        disabled={savingId === r._id}
                        onChange={(value) => updateRow(r._id, { status: value })}
                        className="h-9 w-40 text-[13px]"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <GradeCell
                        row={r}
                        disabled={savingId === r._id}
                        onChange={(value) => updateRow(r._id, { assignedGrade: value })}
                        onOpenAi={() => setAiGradingRow(r)}
                        className="h-9 w-24 text-[13px]"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <MarketplaceCell row={r} onList={() => setListingRow(r)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cards — below md */}
          <div className="mt-6 space-y-3 md:hidden">
            {filtered.map((r) => (
              <div key={r._id} className="rounded-lg border border-line bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-[16px] text-navy">{r.vehicleType}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[12.5px] text-slate">
                      <MapPin size={12} /> {r.city}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-[16px] text-navy">
                      {formatInr(r.estimatedTotalInr)}
                    </p>
                    <p className="mt-0.5 text-[12px] text-slate">
                      {r.estimatedAgeYears} yrs · {r.estimatedCapacityPct}% capacity
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div>
                    <p className="eyebrow text-slate">Status</p>
                    <StatusSelect
                      row={r}
                      disabled={savingId === r._id}
                      onChange={(value) => updateRow(r._id, { status: value })}
                      className="mt-1.5 h-9 w-full text-[13px]"
                    />
                  </div>
                  <div>
                    <p className="eyebrow text-slate">Assigned grade</p>
                    <GradeCell
                      row={r}
                      disabled={savingId === r._id}
                      onChange={(value) => updateRow(r._id, { assignedGrade: value })}
                      onOpenAi={() => setAiGradingRow(r)}
                      className="mt-1.5 h-9 w-full text-[13px]"
                    />
                  </div>
                </div>

                <div className="mt-4 border-t border-line pt-3">
                  <p className="eyebrow text-slate">Marketplace</p>
                  <div className="mt-1.5">
                    <MarketplaceCell row={r} onList={() => setListingRow(r)} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {listingRow && listingRow.assignedGrade && firebaseUser && (
        <ListPackModal
          requestId={listingRow._id}
          vehicleType={listingRow.vehicleType}
          assignedGrade={listingRow.assignedGrade}
          estimatedCapacityPct={listingRow.estimatedCapacityPct}
          city={listingRow.city}
          getToken={() => firebaseUser.getIdToken()}
          onClose={() => setListingRow(null)}
          onListed={(pack) => {
            setRows((prev) =>
              prev?.map((row) =>
                row._id === listingRow._id
                  ? { ...row, batteryPackId: { _id: "", packId: pack.packId } }
                  : row
              ) ?? null
            );
            setListingRow(null);
          }}
        />
      )}

      {aiGradingRow && firebaseUser && (
        <AiGradeModal
          requestId={aiGradingRow._id}
          initialTelemetry={aiGradingRow.telemetry}
          getToken={() => firebaseUser.getIdToken()}
          onClose={() => setAiGradingRow(null)}
          onApply={(grade) => updateRow(aiGradingRow._id, { assignedGrade: grade })}
        />
      )}
    </div>
  );
}

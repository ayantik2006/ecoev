import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { BatteryPack } from "@/models/BatteryPack";
import { requireRole, authErrorResponse } from "@/lib/auth/requireRole";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ packId: string }> }
) {
  const { packId } = await params;
  await connectToDatabase();

  const pack = await BatteryPack.findOne({ packId }).lean();
  if (!pack) {
    return NextResponse.json({ error: "Battery pack not found" }, { status: 404 });
  }

  return NextResponse.json({ pack });
}

interface PatchBody {
  grade?: "A" | "B" | "C" | "Scrap";
  status?: "listed" | "sold" | "in_grading";
  chemistry?: "LFP" | "NMC";
  capacityKwh?: number;
  originalCapacityKwh?: number;
  recommendedUse?: string;
  warrantyMonths?: number;
  warrantyCycles?: number;
  priceInr?: number;
  originalOwnerType?: "individual" | "fleet" | "OEM take-back";
  hubLocation?: string;
  imageUrl?: string;
}

const NUMERIC_FIELDS = [
  "capacityKwh",
  "originalCapacityKwh",
  "warrantyMonths",
  "warrantyCycles",
  "priceInr",
] as const;

const STRING_FIELDS = ["recommendedUse", "hubLocation", "imageUrl"] as const;

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ packId: string }> }
) {
  try {
    await requireRole(req, ["hub_operator"]);
  } catch (err) {
    return authErrorResponse(err);
  }

  const { packId } = await params;
  const body = (await req.json().catch(() => ({}))) as PatchBody;

  const update: Record<string, unknown> = {};

  if (body.grade) {
    if (!["A", "B", "C", "Scrap"].includes(body.grade)) {
      return NextResponse.json({ error: "Invalid grade" }, { status: 400 });
    }
    update.grade = body.grade;
  }
  if (body.status) {
    if (!["listed", "sold", "in_grading"].includes(body.status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    update.status = body.status;
  }
  if (body.chemistry) {
    if (!["LFP", "NMC"].includes(body.chemistry)) {
      return NextResponse.json({ error: "Invalid chemistry" }, { status: 400 });
    }
    update.chemistry = body.chemistry;
  }
  if (body.originalOwnerType) {
    if (!["individual", "fleet", "OEM take-back"].includes(body.originalOwnerType)) {
      return NextResponse.json({ error: "Invalid originalOwnerType" }, { status: 400 });
    }
    update.originalOwnerType = body.originalOwnerType;
  }

  for (const field of NUMERIC_FIELDS) {
    const value = body[field];
    if (value === undefined) continue;
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
      return NextResponse.json({ error: `Invalid value for ${field}` }, { status: 400 });
    }
    update[field] = value;
  }

  for (const field of STRING_FIELDS) {
    const value = body[field];
    if (value === undefined) continue;
    if (typeof value !== "string" || !value.trim()) {
      return NextResponse.json({ error: `Invalid value for ${field}` }, { status: 400 });
    }
    update[field] = value.trim();
  }

  const effectiveCapacity = update.capacityKwh as number | undefined;
  const effectiveOriginal = update.originalCapacityKwh as number | undefined;
  if (effectiveCapacity !== undefined || effectiveOriginal !== undefined) {
    await connectToDatabase();
    const existing = await BatteryPack.findOne({ packId }).lean<{
      capacityKwh: number;
      originalCapacityKwh: number;
    }>();
    if (!existing) {
      return NextResponse.json({ error: "Battery pack not found" }, { status: 404 });
    }
    const capacityKwh = effectiveCapacity ?? existing.capacityKwh;
    const originalCapacityKwh = effectiveOriginal ?? existing.originalCapacityKwh;
    if (capacityKwh > originalCapacityKwh) {
      return NextResponse.json(
        { error: "Capacity can't exceed original capacity" },
        { status: 400 }
      );
    }
    update.capacityRetainedPct = Math.round((capacityKwh / originalCapacityKwh) * 100);
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
  }

  await connectToDatabase();
  const pack = await BatteryPack.findOneAndUpdate(
    { packId },
    { $set: update },
    { new: true }
  ).lean();

  if (!pack) {
    return NextResponse.json({ error: "Battery pack not found" }, { status: 404 });
  }

  return NextResponse.json({ pack });
}

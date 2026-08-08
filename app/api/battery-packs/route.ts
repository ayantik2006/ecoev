import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { BatteryPack } from "@/models/BatteryPack";
import { requireRole } from "@/lib/auth/requireRole";

export async function GET(req: NextRequest) {
  await connectToDatabase();

  const params = req.nextUrl.searchParams;
  const grade = params.get("grade");
  const chemistry = params.get("chemistry");
  const minPrice = params.get("minPrice");
  const maxPrice = params.get("maxPrice");
  const use = params.get("use");

  const query: Record<string, unknown> = { status: "listed" };

  // Hub operators managing inventory need to see every status, not just "listed" —
  // gated behind a real role check so this can't be used to bypass the public filter.
  if (params.get("all") === "true") {
    try {
      await requireRole(req, ["hub_operator"]);
      delete query.status;
    } catch {
      // fall through with the public "listed"-only filter
    }
  }

  if (grade) query.grade = grade;
  if (chemistry) query.chemistry = chemistry;
  if (use) query.recommendedUse = use;
  if (minPrice || maxPrice) {
    query.priceInr = {
      ...(minPrice ? { $gte: Number(minPrice) } : {}),
      ...(maxPrice ? { $lte: Number(maxPrice) } : {}),
    };
  }

  const packs = await BatteryPack.find(query).sort({ createdAt: -1 }).lean();

  return NextResponse.json({ packs });
}

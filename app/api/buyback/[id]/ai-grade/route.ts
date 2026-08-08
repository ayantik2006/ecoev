import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { BuyBackRequest } from "@/models/BuyBackRequest";
import { requireRole, authErrorResponse } from "@/lib/auth/requireRole";
import { requestAiGrade, AiGradingUnavailableError, type BatteryTelemetry } from "@/lib/aiGrading";

// The deployed AI service (Render free tier) can cold-start for 30-60s.
export const maxDuration = 60;

const TELEMETRY_FIELDS = [
  "voltage_mean",
  "voltage_std",
  "voltage_min",
  "voltage_max",
  "current_mean",
  "current_std",
  "temperature_mean",
  "temperature_std",
  "cycle_number",
  "energy_wh",
  "Re",
  "Rct",
] as const;

function sanitizeTelemetry(input: unknown): BatteryTelemetry {
  const out: BatteryTelemetry = {};
  if (!input || typeof input !== "object") return out;
  const obj = input as Record<string, unknown>;
  for (const field of TELEMETRY_FIELDS) {
    const val = obj[field];
    if (typeof val === "number" && Number.isFinite(val)) {
      out[field] = val;
    }
  }
  return out;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(req, ["hub_operator"]);
  } catch (err) {
    return authErrorResponse(err);
  }

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const telemetry = sanitizeTelemetry(body?.telemetry);

  await connectToDatabase();

  let suggestion;
  try {
    suggestion = await requestAiGrade(telemetry);
  } catch (err) {
    if (err instanceof AiGradingUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 502 });
    }
    return NextResponse.json({ error: "AI grading failed" }, { status: 500 });
  }

  const request = await BuyBackRequest.findByIdAndUpdate(
    id,
    {
      $set: {
        telemetry,
        aiSuggestion: {
          grade: suggestion.grade,
          confidence: suggestion.confidence,
          probabilities: suggestion.probabilities,
          modelVersion: suggestion.modelVersion,
          generatedAt: new Date(),
        },
      },
    },
    { new: true }
  ).lean();

  if (!request) {
    return NextResponse.json({ error: "Buy-back request not found" }, { status: 404 });
  }

  return NextResponse.json({
    request,
    ai: suggestion,
  });
}

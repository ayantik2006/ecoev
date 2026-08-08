import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { BuyBackRequest } from "@/models/BuyBackRequest";
import { requireRole, authErrorResponse } from "@/lib/auth/requireRole";
import { requestThermalGrade, AiGradingUnavailableError } from "@/lib/aiGrading";

// The deployed AI service (Render free tier) can cold-start for 30-60s.
export const maxDuration = 60;

const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/jpg"]);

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

  const form = await req.formData().catch(() => null);
  const file = form?.get("image");
  if (!file || !(file instanceof Blob)) {
    return NextResponse.json({ error: "Missing thermal image" }, { status: 400 });
  }
  if (file.type && !ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json({ error: "Image must be PNG or JPG" }, { status: 400 });
  }

  let suggestion;
  try {
    suggestion = await requestThermalGrade(file, "thermal.png");
  } catch (err) {
    if (err instanceof AiGradingUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 502 });
    }
    return NextResponse.json({ error: "Thermal grading failed" }, { status: 500 });
  }

  await connectToDatabase();
  const request = await BuyBackRequest.findByIdAndUpdate(
    id,
    {
      $set: {
        aiThermalSuggestion: {
          grade: suggestion.grade,
          confidence: suggestion.confidence,
          probabilities: suggestion.probabilities,
          isSyntheticModel: suggestion.isSyntheticModel,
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

  return NextResponse.json({ request, thermal: suggestion });
}

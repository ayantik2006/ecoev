import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { BuyBackRequest } from "@/models/BuyBackRequest";
import { requireRole, authErrorResponse } from "@/lib/auth/requireRole";

export async function PATCH(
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
  const { status, assignedGrade } = body as { status?: string; assignedGrade?: string };

  await connectToDatabase();
  const update: Record<string, unknown> = {};
  if (status) update.status = status;
  if (assignedGrade) update.assignedGrade = assignedGrade;

  const request = await BuyBackRequest.findByIdAndUpdate(id, { $set: update }, { new: true }).lean();
  if (!request) {
    return NextResponse.json({ error: "Buy-back request not found" }, { status: 404 });
  }

  return NextResponse.json({ request });
}

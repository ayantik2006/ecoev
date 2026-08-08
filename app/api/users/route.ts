import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/models/User";
import { requireRole, authErrorResponse } from "@/lib/auth/requireRole";

export async function GET(req: NextRequest) {
  try {
    await requireRole(req, ["hub_operator"]);
  } catch (err) {
    return authErrorResponse(err);
  }

  await connectToDatabase();

  const users = await User.find({}, "name email role phone createdAt")
    .sort({ createdAt: -1 })
    .lean();

  return NextResponse.json({ users });
}

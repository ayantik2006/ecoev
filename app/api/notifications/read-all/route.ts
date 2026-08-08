import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { Notification } from "@/models/Notification";
import { requireUser, authErrorResponse } from "@/lib/auth/requireRole";

export async function PATCH(req: NextRequest) {
  let user;
  try {
    user = await requireUser(req);
  } catch (err) {
    return authErrorResponse(err);
  }

  await connectToDatabase();
  await Notification.updateMany(
    { userId: user._id, read: false },
    { $set: { read: true } }
  );

  return NextResponse.json({ ok: true });
}

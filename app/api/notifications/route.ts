import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { Notification } from "@/models/Notification";
import { requireUser, authErrorResponse } from "@/lib/auth/requireRole";

export async function GET(req: NextRequest) {
  let user;
  try {
    user = await requireUser(req);
  } catch (err) {
    return authErrorResponse(err);
  }

  await connectToDatabase();

  const unreadOnly = req.nextUrl.searchParams.get("unreadOnly") === "true";
  const query: Record<string, unknown> = { userId: user._id };
  if (unreadOnly) query.read = false;

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(query).sort({ createdAt: -1 }).limit(30).lean(),
    Notification.countDocuments({ userId: user._id, read: false }),
  ]);

  return NextResponse.json({ notifications, unreadCount });
}

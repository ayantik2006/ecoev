import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/models/User";
import { Conversation } from "@/models/Conversation";
import { requireRole, authErrorResponse } from "@/lib/auth/requireRole";
import { getOrCreateConversation } from "@/lib/chat";

// Lets an admin (hub_operator) open or start a conversation with a given
// buyer/seller from the Users page, even if that user has never opened chat.
export async function POST(req: NextRequest) {
  try {
    await requireRole(req, ["hub_operator"]);
  } catch (err) {
    return authErrorResponse(err);
  }

  const body = await req.json().catch(() => ({}));
  const userId = typeof body.userId === "string" ? body.userId : "";
  if (!userId) {
    return NextResponse.json({ error: "userId is required" }, { status: 400 });
  }

  await connectToDatabase();
  const targetUser = await User.findById(userId).lean();
  if (!targetUser) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  if (targetUser.role === "hub_operator") {
    return NextResponse.json({ error: "Cannot message another admin" }, { status: 400 });
  }

  const conversation = await getOrCreateConversation(userId);
  const populated = await Conversation.findById(conversation._id)
    .populate("userId", "name email role avatarUrl")
    .lean();

  return NextResponse.json({ conversation: populated });
}

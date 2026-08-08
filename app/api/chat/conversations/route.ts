import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { Conversation } from "@/models/Conversation";
import { requireUser, authErrorResponse } from "@/lib/auth/requireRole";
import { getOrCreateConversation } from "@/lib/chat";

export async function GET(req: NextRequest) {
  let user;
  try {
    user = await requireUser(req);
  } catch (err) {
    return authErrorResponse(err);
  }

  await connectToDatabase();

  if (user.role === "hub_operator") {
    const conversations = await Conversation.find({})
      .sort({ lastMessageAt: -1 })
      .populate("userId", "name email role avatarUrl")
      .lean();
    return NextResponse.json({ conversations });
  }

  const conversation = await getOrCreateConversation(String(user._id));
  return NextResponse.json({ conversation });
}

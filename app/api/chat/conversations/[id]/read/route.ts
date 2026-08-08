import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { Conversation } from "@/models/Conversation";
import { Notification } from "@/models/Notification";
import { requireUser, authErrorResponse } from "@/lib/auth/requireRole";
import { canAccessConversation } from "@/lib/chat";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  let user;
  try {
    user = await requireUser(req);
  } catch (err) {
    return authErrorResponse(err);
  }

  const { id } = await params;
  await connectToDatabase();

  const conversation = await Conversation.findById(id).lean();
  if (!conversation) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }
  if (!canAccessConversation(user, conversation)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const isAdmin = user.role === "hub_operator";
  await Conversation.updateOne(
    { _id: id },
    isAdmin ? { unreadByAdmin: 0 } : { unreadByUser: 0 }
  );
  await Notification.updateMany(
    { userId: user._id, type: "chat_message", relatedId: id, read: false },
    { read: true }
  );

  return NextResponse.json({ ok: true });
}

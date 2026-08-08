import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { Conversation } from "@/models/Conversation";
import { ChatMessage } from "@/models/ChatMessage";
import { requireUser, authErrorResponse } from "@/lib/auth/requireRole";
import { canAccessConversation, sendChatMessage } from "@/lib/chat";

export async function GET(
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

  const messages = await ChatMessage.find({ conversationId: id })
    .sort({ createdAt: 1 })
    .limit(200)
    .lean();

  return NextResponse.json({ messages });
}

export async function POST(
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
  const body = await req.json().catch(() => ({}));
  const text = typeof body.text === "string" ? body.text.trim() : "";

  if (!text) {
    return NextResponse.json({ error: "Message text is required" }, { status: 400 });
  }
  if (text.length > 2000) {
    return NextResponse.json({ error: "Message is too long" }, { status: 400 });
  }

  await connectToDatabase();
  const conversation = await Conversation.findById(id).lean();
  if (!conversation) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }
  if (!canAccessConversation(user, conversation)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const message = await sendChatMessage(
    { _id: String(conversation._id), userId: String(conversation.userId) },
    user,
    text
  );

  return NextResponse.json({ message }, { status: 201 });
}

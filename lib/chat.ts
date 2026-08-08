import { connectToDatabase } from "@/lib/mongodb";
import { Conversation, type ConversationDoc } from "@/models/Conversation";
import { ChatMessage } from "@/models/ChatMessage";
import { notifyUser, notifyRole } from "@/lib/notifications";
import type { UserDoc } from "@/models/User";

export async function getOrCreateConversation(userId: string): Promise<ConversationDoc> {
  await connectToDatabase();
  let conversation = await Conversation.findOne({ userId }).lean<ConversationDoc | null>();
  if (!conversation) {
    const created = await Conversation.create({ userId });
    conversation = created.toObject();
  }
  return conversation as ConversationDoc;
}

export function canAccessConversation(
  user: UserDoc,
  conversation: { userId: unknown }
) {
  return user.role === "hub_operator" || String(conversation.userId) === String(user._id);
}

function preview(text: string) {
  return text.length > 120 ? `${text.slice(0, 117)}…` : text;
}

export async function sendChatMessage(
  conversation: { _id: string; userId: string },
  sender: UserDoc,
  text: string
) {
  await connectToDatabase();
  const isAdmin = sender.role === "hub_operator";

  const message = await ChatMessage.create({
    conversationId: conversation._id,
    senderId: sender._id,
    senderRole: sender.role,
    text,
  });

  await Conversation.updateOne(
    { _id: conversation._id },
    {
      $set: {
        lastMessageAt: message.createdAt,
        lastMessageText: text,
        lastMessageSenderRole: sender.role,
      },
      $inc: isAdmin ? { unreadByUser: 1 } : { unreadByAdmin: 1 },
    }
  );

  if (isAdmin) {
    await notifyUser(String(conversation.userId), {
      type: "chat_message",
      title: "New message from EcoEV support",
      message: preview(text),
      relatedId: String(conversation._id),
    });
  } else {
    await notifyRole("hub_operator", {
      type: "chat_message",
      title: `New message from ${sender.name}`,
      message: preview(text),
      link: "/dashboard/chat",
      relatedId: String(conversation._id),
    });
  }

  return message;
}

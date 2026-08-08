import { Schema, model, models, type InferSchemaType } from "mongoose";

const ChatMessageSchema = new Schema(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: "Conversation", required: true, index: true },
    senderId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    senderRole: {
      type: String,
      enum: ["buyer", "seller", "hub_operator"],
      required: true,
    },
    text: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

ChatMessageSchema.index({ conversationId: 1, createdAt: 1 });

export type ChatMessageDoc = InferSchemaType<typeof ChatMessageSchema> & {
  _id: string;
};

export const ChatMessage =
  models.ChatMessage || model("ChatMessage", ChatMessageSchema);

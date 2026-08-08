import { Schema, model, models, type InferSchemaType } from "mongoose";

// One conversation per buyer/seller — the admin side (hub_operator) is a
// shared inbox, so unreadByAdmin is a single counter any admin can clear.
const ConversationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
    lastMessageAt: { type: Date, default: Date.now },
    lastMessageText: { type: String, default: "" },
    lastMessageSenderRole: {
      type: String,
      enum: ["buyer", "seller", "hub_operator"],
      required: false,
    },
    unreadByUser: { type: Number, default: 0 },
    unreadByAdmin: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

ConversationSchema.index({ lastMessageAt: -1 });

export type ConversationDoc = InferSchemaType<typeof ConversationSchema> & {
  _id: string;
};

export const Conversation =
  models.Conversation || model("Conversation", ConversationSchema);

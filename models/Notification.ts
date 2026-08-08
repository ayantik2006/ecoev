import { Schema, model, models, type InferSchemaType } from "mongoose";

const NotificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: {
      type: String,
      enum: [
        "order_placed",
        "order_confirmed",
        "order_out_for_delivery",
        "order_delivered",
        "order_cancelled",
        "buyback_submitted",
        "buyback_quoted",
        "buyback_pickup_scheduled",
        "buyback_graded",
        "buyback_listed",
        "chat_message",
      ],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    link: { type: String, required: false },
    read: { type: Boolean, default: false, index: true },
    relatedId: { type: Schema.Types.ObjectId, required: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

NotificationSchema.index({ userId: 1, createdAt: -1 });

export type NotificationDoc = InferSchemaType<typeof NotificationSchema> & {
  _id: string;
};

export const Notification =
  models.Notification || model("Notification", NotificationSchema);

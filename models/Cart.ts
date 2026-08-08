import { Schema, model, models, type InferSchemaType } from "mongoose";

const CartItemSchema = new Schema(
  {
    batteryPackId: { type: Schema.Types.ObjectId, ref: "BatteryPack", required: true },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const CartSchema = new Schema(
  {
    buyerId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
    items: { type: [CartItemSchema], default: [] },
  },
  { timestamps: true }
);

export type CartDoc = InferSchemaType<typeof CartSchema> & { _id: string };

export const Cart = models.Cart || model("Cart", CartSchema);

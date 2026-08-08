import { Schema, model, models, type InferSchemaType } from "mongoose";

const DeliveryAddressSchema = new Schema(
  {
    recipientName: { type: String, required: true },
    phone: { type: String, required: true },
    line1: { type: String, required: true },
    line2: { type: String, required: false },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
  },
  { _id: false }
);

const PurchaseRequestSchema = new Schema(
  {
    buyerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    batteryPackId: { type: Schema.Types.ObjectId, ref: "BatteryPack", required: true },
    priceInr: { type: Number, required: true },
    paymentMethod: { type: String, enum: ["cod"], default: "cod", required: true },
    deliveryAddress: { type: DeliveryAddressSchema, required: true },
    status: {
      type: String,
      enum: ["pending", "confirmed", "out_for_delivery", "delivered", "cancelled"],
      default: "pending",
    },
  },
  { timestamps: true }
);

export type PurchaseRequestDoc = InferSchemaType<typeof PurchaseRequestSchema> & {
  _id: string;
};

export const PurchaseRequest =
  models.PurchaseRequest || model("PurchaseRequest", PurchaseRequestSchema);

import { Schema, model, models, type InferSchemaType } from "mongoose";

const BuyBackRequestSchema = new Schema(
  {
    sellerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    vehicleType: { type: String, enum: ["2W", "3W", "4W"], required: true },
    estimatedAgeYears: { type: Number, required: true },
    estimatedCapacityPct: { type: Number, required: true },
    city: { type: String, required: true },
    scrapFloorInr: { type: Number, required: true },
    capacityPremiumInr: { type: Number, required: true },
    estimatedTotalInr: { type: Number, required: true },
    status: {
      type: String,
      enum: ["pending", "quoted", "pickup_scheduled", "graded"],
      default: "pending",
    },
    assignedGrade: {
      type: String,
      enum: ["A", "B", "C", "Scrap"],
      required: false,
    },
    batteryPackId: {
      type: Schema.Types.ObjectId,
      ref: "BatteryPack",
      required: false,
    },
  },
  { timestamps: true }
);

export type BuyBackRequestDoc = InferSchemaType<typeof BuyBackRequestSchema> & {
  _id: string;
};

export const BuyBackRequest =
  models.BuyBackRequest || model("BuyBackRequest", BuyBackRequestSchema);

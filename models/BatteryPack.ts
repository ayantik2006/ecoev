import { Schema, model, models, type InferSchemaType } from "mongoose";

const GradingStageResultSchema = new Schema(
  {
    stage: { type: Number, enum: [1, 2, 3, 4, 5, 6], required: true },
    name: { type: String, required: true },
    result: { type: String, enum: ["pass", "flag", "fail"], required: true },
    detail: { type: String, required: true },
  },
  { _id: false }
);

const BatteryPackSchema = new Schema(
  {
    packId: { type: String, required: true, unique: true, index: true },
    chemistry: { type: String, enum: ["LFP", "NMC"], required: true },
    capacityKwh: { type: Number, required: true },
    originalCapacityKwh: { type: Number, required: true },
    capacityRetainedPct: { type: Number, required: true },
    grade: { type: String, enum: ["A", "B", "C", "Scrap"], required: true },
    recommendedUse: { type: String, required: true },
    warrantyMonths: { type: Number, required: true },
    warrantyCycles: { type: Number, required: true },
    priceInr: { type: Number, required: true },
    originalOwnerType: {
      type: String,
      enum: ["individual", "fleet", "OEM take-back"],
      required: true,
    },
    gradingStages: { type: [GradingStageResultSchema], required: true },
    hubLocation: { type: String, required: true },
    certifiedDate: { type: Date, required: true },
    imageUrl: { type: String, required: false },
    status: {
      type: String,
      enum: ["listed", "sold", "in_grading"],
      default: "listed",
    },
  },
  { timestamps: true }
);

export type BatteryPackDoc = InferSchemaType<typeof BatteryPackSchema> & {
  _id: string;
};

export const BatteryPack =
  models.BatteryPack || model("BatteryPack", BatteryPackSchema);

import { Schema, model, models, type InferSchemaType } from "mongoose";

// Electrical telemetry captured during hub intake (Capacity Test / Impedance
// Spectroscopy stages). Every field is optional — the AI grading service
// imputes missing values, but the more that's filled in the more reliable
// its suggestion is.
const TelemetrySchema = new Schema(
  {
    voltage_mean: { type: Number, required: false },
    voltage_std: { type: Number, required: false },
    voltage_min: { type: Number, required: false },
    voltage_max: { type: Number, required: false },
    current_mean: { type: Number, required: false },
    current_std: { type: Number, required: false },
    temperature_mean: { type: Number, required: false },
    temperature_std: { type: Number, required: false },
    cycle_number: { type: Number, required: false },
    energy_wh: { type: Number, required: false },
    Re: { type: Number, required: false },
    Rct: { type: Number, required: false },
  },
  { _id: false }
);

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
    telemetry: { type: TelemetrySchema, required: false },
    aiSuggestion: {
      type: new Schema(
        {
          grade: { type: String, enum: ["A", "B", "C", "Scrap"], required: true },
          confidence: { type: Number, required: true },
          probabilities: { type: Schema.Types.Mixed, required: true },
          modelVersion: { type: String, required: true },
          generatedAt: { type: Date, required: true },
        },
        { _id: false }
      ),
      required: false,
    },
    // Prototype thermal-image read — advisory only, never auto-applied to
    // assignedGrade. Model was trained on synthetic thermal patterns only.
    aiThermalSuggestion: {
      type: new Schema(
        {
          grade: { type: String, enum: ["A", "B", "C", "Scrap"], required: true },
          confidence: { type: Number, required: true },
          probabilities: { type: Schema.Types.Mixed, required: true },
          isSyntheticModel: { type: Boolean, required: true },
          modelVersion: { type: String, required: true },
          generatedAt: { type: Date, required: true },
        },
        { _id: false }
      ),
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

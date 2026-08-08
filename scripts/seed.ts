import "dotenv/config";
import mongoose from "mongoose";
import { BatteryPack } from "../models/BatteryPack";
import { GRADING_STAGES } from "../lib/grading";

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  throw new Error("MONGODB_URI is not set — copy .env.example to .env.local first");
}

function stageResult(
  stage: (typeof GRADING_STAGES)[number],
  result: "pass" | "flag" | "fail",
  detail: string
) {
  return { stage: stage.stage, name: stage.name, result, detail };
}

function packStages(
  outcomes: Array<"pass" | "flag" | "fail">,
  details: string[]
) {
  return GRADING_STAGES.map((stage, i) =>
    stageResult(stage, outcomes[i], details[i])
  );
}

const packs = [
  {
    packId: "ECO-2W-00482",
    chemistry: "LFP",
    capacityKwh: 2.9,
    originalCapacityKwh: 3.4,
    capacityRetainedPct: 85,
    grade: "A",
    recommendedUse: "Solar / telecom backup storage",
    warrantyMonths: 24,
    warrantyCycles: 1500,
    priceInr: 18500,
    originalOwnerType: "individual",
    hubLocation: "Bengaluru Hub",
    gradingStages: packStages(
      ["pass", "pass", "pass", "pass", "pass", "pass"],
      [
        "No swelling, corrosion, or terminal damage found.",
        "412 cycles logged, no BMS fault history.",
        "Insulation resistance 8.2 MΩ — well within safe range.",
        "85.3% of rated capacity retained at C/3 discharge.",
        "Internal resistance nominal, cells balanced within 2mV.",
        "No hotspots under full load; max delta 3.1°C across pack.",
      ]
    ),
  },
  {
    packId: "ECO-4W-01193",
    chemistry: "NMC",
    capacityKwh: 28.4,
    originalCapacityKwh: 34.0,
    capacityRetainedPct: 83.5,
    grade: "A",
    recommendedUse: "Commercial backup storage",
    warrantyMonths: 24,
    warrantyCycles: 1200,
    priceInr: 214000,
    originalOwnerType: "fleet",
    hubLocation: "Pune Hub",
    gradingStages: packStages(
      ["pass", "pass", "pass", "pass", "pass", "flag"],
      [
        "Minor surface scuffing on casing, no structural concern.",
        "680 cycles, fleet duty — consistent moderate DoD pattern.",
        "Leakage current within spec across all modules.",
        "83.5% of rated capacity retained.",
        "Slight impedance rise in module 4, within acceptable band.",
        "One module ran 4.8°C warmer under sustained load — flagged for monitoring, not disqualifying.",
      ]
    ),
  },
  {
    packId: "ECO-3W-00761",
    chemistry: "LFP",
    capacityKwh: 4.6,
    originalCapacityKwh: 6.2,
    capacityRetainedPct: 74,
    grade: "B",
    recommendedUse: "Home backup storage",
    warrantyMonths: 18,
    warrantyCycles: 1000,
    priceInr: 26500,
    originalOwnerType: "fleet",
    hubLocation: "Bengaluru Hub",
    gradingStages: packStages(
      ["pass", "pass", "pass", "pass", "flag", "pass"],
      [
        "Light corrosion at one terminal, cleaned and passed.",
        "890 cycles, high-frequency fleet usage logged.",
        "Insulation resistance 5.1 MΩ — within safe range.",
        "74.0% of rated capacity retained.",
        "Moderate impedance spread across cells — graded down accordingly.",
        "Thermal imaging clean, no hotspots.",
      ]
    ),
  },
  {
    packId: "ECO-2W-00905",
    chemistry: "LFP",
    capacityKwh: 2.4,
    originalCapacityKwh: 3.2,
    capacityRetainedPct: 71,
    grade: "B",
    recommendedUse: "Solar backup storage",
    warrantyMonths: 18,
    warrantyCycles: 1000,
    priceInr: 15200,
    originalOwnerType: "individual",
    hubLocation: "Delhi Hub",
    gradingStages: packStages(
      ["pass", "pass", "pass", "pass", "pass", "pass"],
      [
        "Casing intact, terminals clean.",
        "540 cycles, moderate depth-of-discharge history.",
        "Leakage current within spec.",
        "71.2% of rated capacity retained.",
        "Impedance nominal for age and cycle count.",
        "No thermal anomalies under load.",
      ]
    ),
  },
  {
    packId: "ECO-4W-01344",
    chemistry: "NMC",
    capacityKwh: 22.1,
    originalCapacityKwh: 32.0,
    capacityRetainedPct: 69,
    grade: "B",
    recommendedUse: "Commercial backup storage",
    warrantyMonths: 18,
    warrantyCycles: 900,
    priceInr: 168000,
    originalOwnerType: "OEM take-back",
    hubLocation: "Pune Hub",
    gradingStages: packStages(
      ["pass", "flag", "pass", "pass", "pass", "pass"],
      [
        "No visible damage.",
        "BMS logs show two deep-discharge fault events, both recovered cleanly.",
        "Insulation resistance nominal.",
        "69.1% of rated capacity retained.",
        "Impedance profile consistent across modules.",
        "Thermal imaging clean.",
      ]
    ),
  },
  {
    packId: "ECO-3W-00512",
    chemistry: "LFP",
    capacityKwh: 3.8,
    originalCapacityKwh: 6.0,
    capacityRetainedPct: 63,
    grade: "C",
    recommendedUse: "Streetlight / low-cycle storage",
    warrantyMonths: 12,
    warrantyCycles: 600,
    priceInr: 14000,
    originalOwnerType: "fleet",
    hubLocation: "Chennai Hub",
    gradingStages: packStages(
      ["pass", "pass", "pass", "pass", "flag", "flag"],
      [
        "Minor casing wear consistent with age.",
        "1120 cycles logged, heavy fleet duty cycle.",
        "Insulation resistance within spec.",
        "63.4% of rated capacity retained.",
        "Elevated impedance in two cells — usable but capacity-limited.",
        "Slight thermal imbalance under sustained load, within C-grade tolerance.",
      ]
    ),
  },
  {
    packId: "ECO-2W-01021",
    chemistry: "LFP",
    capacityKwh: 1.9,
    originalCapacityKwh: 3.2,
    capacityRetainedPct: 59,
    grade: "C",
    recommendedUse: "Low-cycle stationary storage",
    warrantyMonths: 12,
    warrantyCycles: 500,
    priceInr: 9800,
    originalOwnerType: "individual",
    hubLocation: "Bengaluru Hub",
    gradingStages: packStages(
      ["pass", "pass", "flag", "pass", "flag", "pass"],
      [
        "Casing shows cosmetic scratches only.",
        "760 cycles, mixed usage pattern.",
        "Insulation resistance slightly below ideal but within safe threshold.",
        "59.0% of rated capacity retained.",
        "Cell imbalance detected, capped recommended use accordingly.",
        "Thermal imaging clean.",
      ]
    ),
  },
  {
    packId: "ECO-4W-00887",
    chemistry: "NMC",
    capacityKwh: 17.6,
    originalCapacityKwh: 30.0,
    capacityRetainedPct: 55,
    grade: "C",
    recommendedUse: "Streetlight / low-cycle storage",
    warrantyMonths: 12,
    warrantyCycles: 500,
    priceInr: 98000,
    originalOwnerType: "fleet",
    hubLocation: "Delhi Hub",
    gradingStages: packStages(
      ["pass", "flag", "pass", "pass", "flag", "flag"],
      [
        "No structural damage.",
        "BMS logs show frequent fast-charge cycling.",
        "Insulation resistance nominal.",
        "55.3% of rated capacity retained.",
        "Notable impedance rise across most cells.",
        "Uneven thermal profile — flagged, within C-grade limits.",
      ]
    ),
  },
  {
    packId: "ECO-3W-00398",
    chemistry: "LFP",
    capacityKwh: 2.6,
    originalCapacityKwh: 6.0,
    capacityRetainedPct: 41,
    grade: "Scrap",
    recommendedUse: "Material recovery & recycling",
    warrantyMonths: 0,
    warrantyCycles: 0,
    priceInr: 4200,
    originalOwnerType: "fleet",
    hubLocation: "Chennai Hub",
    gradingStages: packStages(
      ["flag", "pass", "fail", "pass", "fail", "flag"],
      [
        "Visible casing swelling on two modules.",
        "1480 cycles, end-of-life duty pattern.",
        "Insulation resistance below safe threshold — routed to recycling.",
        "41.2% of rated capacity retained.",
        "Severe impedance spread, multiple cells non-viable.",
        "Localized hotspot detected under load.",
      ]
    ),
  },
  {
    packId: "ECO-2W-01187",
    chemistry: "LFP",
    capacityKwh: 1.2,
    originalCapacityKwh: 3.0,
    capacityRetainedPct: 38,
    grade: "Scrap",
    recommendedUse: "Material recovery & recycling",
    warrantyMonths: 0,
    warrantyCycles: 0,
    priceInr: 2600,
    originalOwnerType: "individual",
    hubLocation: "Bengaluru Hub",
    gradingStages: packStages(
      ["pass", "pass", "fail", "pass", "fail", "pass"],
      [
        "Casing intact.",
        "980 cycles logged.",
        "Insulation resistance below safe threshold.",
        "38.4% of rated capacity retained.",
        "Multiple cells show severe capacity fade.",
        "Thermal imaging clean.",
      ]
    ),
  },
  {
    packId: "ECO-4W-01502",
    chemistry: "NMC",
    capacityKwh: 25.9,
    originalCapacityKwh: 32.0,
    capacityRetainedPct: 81,
    grade: "A",
    recommendedUse: "Solar / telecom backup storage",
    warrantyMonths: 24,
    warrantyCycles: 1300,
    priceInr: 196000,
    originalOwnerType: "OEM take-back",
    hubLocation: "Pune Hub",
    gradingStages: packStages(
      ["pass", "pass", "pass", "pass", "pass", "pass"],
      [
        "Factory take-back, no external damage.",
        "310 cycles, low-stress duty cycle.",
        "Insulation resistance excellent.",
        "80.9% of rated capacity retained.",
        "Cells tightly balanced.",
        "No thermal anomalies.",
      ]
    ),
  },
  {
    packId: "ECO-3W-00944",
    chemistry: "LFP",
    capacityKwh: 5.1,
    originalCapacityKwh: 6.0,
    capacityRetainedPct: 85,
    grade: "A",
    recommendedUse: "Telecom backup storage",
    warrantyMonths: 24,
    warrantyCycles: 1500,
    priceInr: 34500,
    originalOwnerType: "fleet",
    hubLocation: "Chennai Hub",
    gradingStages: packStages(
      ["pass", "pass", "pass", "pass", "pass", "pass"],
      [
        "No damage found.",
        "295 cycles, light fleet duty.",
        "Insulation resistance excellent.",
        "85.0% of rated capacity retained.",
        "Cells well balanced.",
        "No thermal anomalies.",
      ]
    ),
  },
] as const;

async function main() {
  await mongoose.connect(MONGODB_URI as string);
  console.log("Connected to MongoDB");

  await BatteryPack.deleteMany({});
  console.log("Cleared existing BatteryPack documents");

  const now = new Date();
  const docs = packs.map((p, i) => ({
    ...p,
    status: "listed" as const,
    certifiedDate: new Date(now.getTime() - i * 1000 * 60 * 60 * 24 * 7),
  }));

  await BatteryPack.insertMany(docs);
  console.log(`Seeded ${docs.length} battery packs`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

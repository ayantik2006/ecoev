export type VehicleType = "2W" | "3W" | "4W";

export const SCRAP_FLOOR_INR: Record<VehicleType, number> = {
  "2W": 2500,
  "3W": 6000,
  "4W": 35000,
};

export const REPLACEMENT_COST_INR: Record<VehicleType, number> = {
  "2W": 28000,
  "3W": 70000,
  "4W": 450000,
};

export function calculateQuote(vehicleType: VehicleType, estimatedCapacityPct: number) {
  const clampedPct = Math.min(100, Math.max(0, estimatedCapacityPct));
  const scrapFloorInr = SCRAP_FLOOR_INR[vehicleType];
  const capacityPremiumInr = Math.round(
    (clampedPct / 100) * REPLACEMENT_COST_INR[vehicleType] * 0.4
  );
  const estimatedTotalInr = scrapFloorInr + capacityPremiumInr;
  return { scrapFloorInr, capacityPremiumInr, estimatedTotalInr };
}

export function generatePackId(vehicleType: "2W" | "3W" | "4W"): string {
  const suffix = Math.floor(10000 + Math.random() * 90000);
  return `ECO-${vehicleType}-${suffix}`;
}

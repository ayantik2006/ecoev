import { BatteryPack } from "@/models/BatteryPack";

const PINCODE_RE = /^\d{6}$/;
const PHONE_RE = /^[6-9]\d{9}$/;

const REQUIRED_ADDRESS_FIELDS = [
  "recipientName",
  "phone",
  "line1",
  "city",
  "state",
  "pincode",
] as const;

export interface DeliveryAddressInput {
  recipientName?: string;
  phone?: string;
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

export interface DeliveryAddress {
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export class DeliveryAddressError extends Error {}

export function normalizeDeliveryAddress(addr: DeliveryAddressInput | undefined): DeliveryAddress {
  const a = addr ?? {};
  for (const field of REQUIRED_ADDRESS_FIELDS) {
    if (!a[field]?.trim()) {
      throw new DeliveryAddressError(`Delivery address is missing "${field}"`);
    }
  }
  if (!PINCODE_RE.test(a.pincode!.trim())) {
    throw new DeliveryAddressError("Enter a valid 6-digit pincode");
  }
  if (!PHONE_RE.test(a.phone!.trim())) {
    throw new DeliveryAddressError("Enter a valid 10-digit phone number");
  }
  return {
    recipientName: a.recipientName!.trim(),
    phone: a.phone!.trim(),
    line1: a.line1!.trim(),
    line2: a.line2?.trim() || undefined,
    city: a.city!.trim(),
    state: a.state!.trim(),
    pincode: a.pincode!.trim(),
  };
}

/**
 * Atomically flips a pack from "listed" to "sold" so two buyers can't both
 * check out the same physical unit. Returns null if it was already taken.
 */
export async function reservePackForPurchase(batteryPackId: string) {
  return BatteryPack.findOneAndUpdate(
    { _id: batteryPackId, status: "listed" },
    { $set: { status: "sold" } },
    { new: true }
  );
}

export async function releasePack(batteryPackId: string) {
  await BatteryPack.updateOne(
    { _id: batteryPackId, status: "sold" },
    { $set: { status: "listed" } }
  );
}

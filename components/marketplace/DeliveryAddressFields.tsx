"use client";

import { Input, Label } from "@/components/ui/input";

export interface DeliveryAddressValues {
  recipientName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
}

export const EMPTY_DELIVERY_ADDRESS: DeliveryAddressValues = {
  recipientName: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  pincode: "",
};

interface Props {
  value: DeliveryAddressValues;
  onChange: (patch: Partial<DeliveryAddressValues>) => void;
  idPrefix?: string;
}

export function DeliveryAddressFields({ value, onChange, idPrefix = "addr" }: Props) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor={`${idPrefix}-recipientName`}>Recipient name</Label>
          <Input
            id={`${idPrefix}-recipientName`}
            required
            value={value.recipientName}
            onChange={(e) => onChange({ recipientName: e.target.value })}
          />
        </div>
        <div>
          <Label htmlFor={`${idPrefix}-phone`}>Phone number</Label>
          <Input
            id={`${idPrefix}-phone`}
            type="tel"
            required
            inputMode="numeric"
            pattern="[6-9][0-9]{9}"
            title="10-digit mobile number"
            value={value.phone}
            onChange={(e) => onChange({ phone: e.target.value })}
          />
        </div>
      </div>

      <div>
        <Label htmlFor={`${idPrefix}-line1`}>Address line 1</Label>
        <Input
          id={`${idPrefix}-line1`}
          required
          placeholder="House / flat, street"
          value={value.line1}
          onChange={(e) => onChange({ line1: e.target.value })}
        />
      </div>

      <div>
        <Label htmlFor={`${idPrefix}-line2`}>Address line 2 (optional)</Label>
        <Input
          id={`${idPrefix}-line2`}
          placeholder="Landmark, area"
          value={value.line2}
          onChange={(e) => onChange({ line2: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <Label htmlFor={`${idPrefix}-city`}>City</Label>
          <Input id={`${idPrefix}-city`} required value={value.city} onChange={(e) => onChange({ city: e.target.value })} />
        </div>
        <div>
          <Label htmlFor={`${idPrefix}-state`}>State</Label>
          <Input id={`${idPrefix}-state`} required value={value.state} onChange={(e) => onChange({ state: e.target.value })} />
        </div>
        <div>
          <Label htmlFor={`${idPrefix}-pincode`}>Pincode</Label>
          <Input
            id={`${idPrefix}-pincode`}
            required
            inputMode="numeric"
            pattern="[0-9]{6}"
            title="6-digit pincode"
            value={value.pincode}
            onChange={(e) => onChange({ pincode: e.target.value })}
          />
        </div>
      </div>
    </div>
  );
}

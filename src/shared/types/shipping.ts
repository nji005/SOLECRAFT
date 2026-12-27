import type { ShippingMethodId } from "@/shared/schemas/checkout.schema";

export type ShippingZoneKey =
  | "JABODETABEK"
  | "JAWA"
  | "BALI_NUSA"
  | "SUMATRA"
  | "KALIMANTAN_SULAWESI"
  | "PAPUA_MALUKU";

export interface QuotedShippingMethod {
  id: ShippingMethodId;
  courier: string;
  title: string;
  description: string;
  summaryLabel: string;
  cost: number;
  estimatedDays: string;
  available: boolean;
  unavailableReason?: string;
  zoneLabel: string;
  source: "biteship" | "zoned_table";
}

export interface ShippingQuoteResult {
  zoneKey: ShippingZoneKey;
  zoneLabel: string;
  totalWeightGrams: number;
  methods: QuotedShippingMethod[];
}

import "server-only";
import {
  isInstantCourierEligible,
  SHIPPING_METHODS,
  type ShippingMethodId,
} from "@/shared/schemas/checkout.schema";
import type {
  QuotedShippingMethod,
  ShippingQuoteResult,
  ShippingZoneKey,
} from "@/shared/types/shipping";

export type { QuotedShippingMethod, ShippingQuoteResult, ShippingZoneKey };

export const WEIGHT_PER_PAIR_GRAMS = 1200; // 1.200g per pasang + double box

interface ZoneRateConfig {
  label: string;
  jneYesBase: number;
  jneYesPerExtraKg: number;
  sicepatRegBase: number;
  sicepatRegPerExtraKg: number;
  sicepatFreeThreshold: number;
  instantFlat: number | null;
}

const ZONE_RATES: Record<ShippingZoneKey, ZoneRateConfig> = {
  JABODETABEK: {
    label: "Jabodetabek",
    jneYesBase: 28000,
    jneYesPerExtraKg: 12000,
    sicepatRegBase: 16000,
    sicepatRegPerExtraKg: 8000,
    sicepatFreeThreshold: 2000000,
    instantFlat: 45000,
  },
  JAWA: {
    label: "Pulau Jawa",
    jneYesBase: 35000,
    jneYesPerExtraKg: 15000,
    sicepatRegBase: 22000,
    sicepatRegPerExtraKg: 10000,
    sicepatFreeThreshold: 2000000,
    instantFlat: null,
  },
  BALI_NUSA: {
    label: "Bali & Nusa Tenggara",
    jneYesBase: 48000,
    jneYesPerExtraKg: 20000,
    sicepatRegBase: 32000,
    sicepatRegPerExtraKg: 14000,
    sicepatFreeThreshold: 2500000,
    instantFlat: null,
  },
  SUMATRA: {
    label: "Sumatra",
    jneYesBase: 52000,
    jneYesPerExtraKg: 22000,
    sicepatRegBase: 35000,
    sicepatRegPerExtraKg: 16000,
    sicepatFreeThreshold: 2500000,
    instantFlat: null,
  },
  KALIMANTAN_SULAWESI: {
    label: "Kalimantan & Sulawesi",
    jneYesBase: 62000,
    jneYesPerExtraKg: 26000,
    sicepatRegBase: 42000,
    sicepatRegPerExtraKg: 18000,
    sicepatFreeThreshold: 3000000,
    instantFlat: null,
  },
  PAPUA_MALUKU: {
    label: "Papua & Maluku",
    jneYesBase: 85000,
    jneYesPerExtraKg: 35000,
    sicepatRegBase: 65000,
    sicepatRegPerExtraKg: 28000,
    sicepatFreeThreshold: 3500000,
    instantFlat: null,
  },
};

export function resolveShippingZone(
  city: string,
  province: string
): ShippingZoneKey {
  if (isInstantCourierEligible(city, province)) {
    return "JABODETABEK";
  }

  const text = `${province} ${city}`.toLowerCase();

  if (/(papua|maluku|ternate|ambon|jayapura|sorong|merauke)/.test(text)) {
    return "PAPUA_MALUKU";
  }

  if (
    /(kalimantan|sulawesi|gorontalo|makassar|manado|balikpapan|samarinda|pontianak|banjarmasin|palu|kendari)/.test(
      text
    )
  ) {
    return "KALIMANTAN_SULAWESI";
  }

  if (
    /(bali|nusa tenggara|ntb|ntt|denpasar|badung|mataram|kupang|lombok)/.test(
      text
    )
  ) {
    return "BALI_NUSA";
  }

  if (
    /(sumatra|sumatera|aceh|medan|padang|pekanbaru|riau|batam|jambi|palembang|bengkulu|lampung|bangka|belitung)/.test(
      text
    )
  ) {
    return "SUMATRA";
  }

  return "JAWA";
}

interface BiteshipRateEntry {
  courier_code?: string;
  courier_service_code?: string;
  price?: number;
  duration?: string;
}

async function fetchBiteshipRates(params: {
  destinationPostalCode: string;
  totalWeightGrams: number;
  subtotal: number;
  totalPairs: number;
}): Promise<Partial<Record<ShippingMethodId, { cost: number; duration?: string }>> | null> {
  const apiKey = process.env.BITESHIP_API_KEY?.trim();
  if (!apiKey) return null;

  const cleanPostal = params.destinationPostalCode.replace(/\D/g, "");
  if (cleanPostal.length !== 5) return null;

  try {
    const response = await fetch("https://api.biteship.com/v1/rates/couriers", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: apiKey,
      },
      body: JSON.stringify({
        origin_postal_code: 12190, // SoleCraft Jakarta Selatan warehouse
        destination_postal_code: Number(cleanPostal),
        couriers: "jne,sicepat,gojek,grab",
        items: [
          {
            name: "Sneakers Double-Box",
            value: Math.max(100000, params.subtotal),
            weight: params.totalWeightGrams,
            quantity: Math.max(1, params.totalPairs),
          },
        ],
      }),
      cache: "no-store",
    });

    if (!response.ok) return null;
    const json = (await response.json()) as { pricing?: BiteshipRateEntry[] };
    const pricing = Array.isArray(json.pricing) ? json.pricing : [];
    if (pricing.length === 0) return null;

    const mapped: Partial<
      Record<ShippingMethodId, { cost: number; duration?: string }>
    > = {};

    const jneYes = pricing.find(
      (p) =>
        p.courier_code === "jne" &&
        (p.courier_service_code === "yes" || p.courier_service_code === "reg")
    );
    if (jneYes?.price) {
      mapped["jne-yes"] = {
        cost: Math.round(jneYes.price),
        duration: jneYes.duration,
      };
    }

    const sicepatReg = pricing.find(
      (p) =>
        p.courier_code === "sicepat" &&
        (p.courier_service_code === "reg" || p.courier_service_code === "best")
    );
    if (sicepatReg?.price) {
      mapped["sicepat-reg"] = {
        cost: Math.round(sicepatReg.price),
        duration: sicepatReg.duration,
      };
    }

    const instant = pricing.find(
      (p) =>
        (p.courier_code === "gojek" || p.courier_code === "grab") &&
        p.courier_service_code === "instant"
    );
    if (instant?.price) {
      mapped.instant = {
        cost: Math.round(instant.price),
        duration: instant.duration,
      };
    }

    return mapped;
  } catch (error) {
    console.warn("[shipping.service] Biteship fallback ke tabel zona:", error);
    return null;
  }
}

export async function quoteShippingRates(params: {
  city: string;
  province: string;
  postalCode?: string;
  totalPairs: number;
  subtotal: number;
  hasPreOrderItems: boolean;
}): Promise<{
  zoneKey: ShippingZoneKey;
  zoneLabel: string;
  totalWeightGrams: number;
  methods: QuotedShippingMethod[];
}> {
  const safePairs = Math.max(1, params.totalPairs);
  const totalWeightGrams = safePairs * WEIGHT_PER_PAIR_GRAMS;
  const billableKg = Math.max(1, Math.ceil(totalWeightGrams / 1000));
  const extraKg = Math.max(0, billableKg - 1);

  const zoneKey = resolveShippingZone(params.city, params.province);
  const zoneCfg = ZONE_RATES[zoneKey];
  const instantAreaEligible = isInstantCourierEligible(
    params.city,
    params.province
  );

  const biteshipRates = params.postalCode
    ? await fetchBiteshipRates({
        destinationPostalCode: params.postalCode,
        totalWeightGrams,
        subtotal: params.subtotal,
        totalPairs: safePairs,
      })
    : null;

  const methods: QuotedShippingMethod[] = SHIPPING_METHODS.map((def) => {
    if (def.id === "jne-yes") {
      const live = biteshipRates?.["jne-yes"];
      const zonedCost = zoneCfg.jneYesBase + extraKg * zoneCfg.jneYesPerExtraKg;
      return {
        id: def.id,
        courier: def.courier,
        title: def.title,
        description: `${def.description} · Zona ${zoneCfg.label} (${(totalWeightGrams / 1000).toFixed(1)} kg)`,
        summaryLabel: def.summaryLabel,
        cost: live ? live.cost : zonedCost,
        estimatedDays: live?.duration ?? "1–2 hari kerja",
        available: true,
        zoneLabel: zoneCfg.label,
        source: live ? "biteship" : "zoned_table",
      };
    }

    if (def.id === "sicepat-reg") {
      const live = biteshipRates?.["sicepat-reg"];
      const rawCost = live
        ? live.cost
        : zoneCfg.sicepatRegBase + extraKg * zoneCfg.sicepatRegPerExtraKg;
      const isFree = params.subtotal >= zoneCfg.sicepatFreeThreshold;
      return {
        id: def.id,
        courier: def.courier,
        title: def.title,
        description: `${def.description} · Zona ${zoneCfg.label} (${(totalWeightGrams / 1000).toFixed(1)} kg)`,
        summaryLabel: def.summaryLabel,
        cost: isFree ? 0 : rawCost,
        estimatedDays: live?.duration ?? "2–4 hari kerja",
        available: true,
        zoneLabel: zoneCfg.label,
        source: live ? "biteship" : "zoned_table",
      };
    }

    // Instant courier
    const blockedByPreOrder = params.hasPreOrderItems;
    const blockedByArea = !instantAreaEligible;
    const live = biteshipRates?.instant;
    const zonedCost = zoneCfg.instantFlat ?? 55000;

    return {
      id: def.id,
      courier: def.courier,
      title: def.title,
      description: def.description,
      summaryLabel: def.summaryLabel,
      cost: live ? live.cost : zonedCost,
      estimatedDays: live?.duration ?? "Hari yang sama (Jabodetabek)",
      available: !blockedByPreOrder && !blockedByArea,
      unavailableReason: blockedByPreOrder
        ? "Tidak tersedia karena keranjang berisi item Pre-Order"
        : blockedByArea
          ? "Hanya tersedia untuk alamat wilayah Jakarta & Jabodetabek"
          : undefined,
      zoneLabel: zoneCfg.label,
      source: live ? "biteship" : "zoned_table",
    };
  });

  return {
    zoneKey,
    zoneLabel: zoneCfg.label,
    totalWeightGrams,
    methods,
  };
}

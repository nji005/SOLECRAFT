import type {
  AvailabilityStatus,
  CatalogQueryParams,
  CatalogSortOption,
  GenderType,
} from "@/shared/types/product";

export type RawSearchParams = Record<string, string | string[] | undefined>;

function toList(value: string | string[] | undefined): string[] {
  if (!value) return [];
  const raw = Array.isArray(value) ? value : [value];
  return raw
    .flatMap((v) => v.split(","))
    .map((v) => v.trim())
    .filter(Boolean);
}

function toSingle(value: string | string[] | undefined): string | null {
  if (!value) return null;
  const first = Array.isArray(value) ? value[0] : value;
  const trimmed = first?.trim();
  return trimmed ? trimmed : null;
}

function toPositiveInt(value: string | string[] | undefined): number | null {
  const str = toSingle(value);
  if (!str) return null;
  const digits = str.replace(/[^0-9]/g, "");
  if (!digits) return null;
  const num = Number.parseInt(digits, 10);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

const VALID_GENDERS = new Set<GenderType>(["MEN", "WOMEN", "UNISEX", "KIDS"]);
const VALID_AVAILABILITY = new Set<AvailabilityStatus>([
  "READY_STOCK",
  "PRE_ORDER",
]);
const VALID_SORTS = new Set<CatalogSortOption>([
  "bestseller",
  "newest",
  "price_asc",
  "price_desc",
]);

export function parseCatalogSearchParams(
  raw: RawSearchParams
): CatalogQueryParams {
  const brands = toList(raw.brand);
  const categories = toList(raw.category);

  const genderRaw = toSingle(raw.gender)?.toUpperCase() as
    | GenderType
    | undefined;
  const gender =
    genderRaw && VALID_GENDERS.has(genderRaw) ? genderRaw : null;

  const availRaw = toSingle(raw.availability)?.toUpperCase() as
    | AvailabilityStatus
    | undefined;
  const availability =
    availRaw && VALID_AVAILABILITY.has(availRaw) ? availRaw : null;

  const sortRaw = toSingle(raw.sort)?.toLowerCase() as
    | CatalogSortOption
    | undefined;
  const sort: CatalogSortOption =
    sortRaw && VALID_SORTS.has(sortRaw) ? sortRaw : "bestseller";

  const size = toSingle(raw.size);
  const minPrice = toPositiveInt(raw.minPrice);
  const maxPrice = toPositiveInt(raw.maxPrice);
  const page = Math.max(1, toPositiveInt(raw.page) ?? 1);
  const q = toSingle(raw.q);

  return {
    brands,
    categories,
    gender,
    size,
    availability,
    minPrice,
    maxPrice,
    sort,
    page,
    pageSize: 9,
    q,
  };
}

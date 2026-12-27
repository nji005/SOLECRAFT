import "dotenv/config";
import {
  AvailabilityType,
  DiscountType,
  Gender,
  PrismaClient,
  UserRole,
} from "@prisma/client";
import { hashPassword } from "better-auth/crypto";
import type { BrandSizeGuide } from "../src/shared/types/size-guide";

const prisma = new PrismaClient();

const BRAND_DATA: Array<{
  name: string;
  slug: string;
  description: string;
  sizeGuideJson: BrandSizeGuide;
}> = [
  {
    name: "Nike",
    slug: "nike",
    description:
      "Iconic performance and lifestyle silhouettes from Beaverton — Dunk, Air Force 1, Air Max, and more.",
    sizeGuideJson: {
      unitNote: "Measurements follow official Nike Men's / Unisex sizing.",
      fitNotes: "Nike Dunk & Air Force 1 fit true to size (AF1 can run 0.5 size large for narrow feet).",
      rows: [
        { us: "6", uk: "5.5", eu: "38.5", cm: "24" },
        { us: "6.5", uk: "6", eu: "39", cm: "24.5" },
        { us: "7", uk: "6", eu: "40", cm: "25" },
        { us: "7.5", uk: "6.5", eu: "40.5", cm: "25.5" },
        { us: "8", uk: "7", eu: "41", cm: "26" },
        { us: "8.5", uk: "7.5", eu: "42", cm: "26.5" },
        { us: "9", uk: "8", eu: "42.5", cm: "27" },
        { us: "9.5", uk: "8.5", eu: "43", cm: "27.5" },
        { us: "10", uk: "9", eu: "44", cm: "28" },
        { us: "10.5", uk: "9.5", eu: "44.5", cm: "28.5" },
        { us: "11", uk: "10", eu: "45", cm: "29" },
        { us: "12", uk: "11", eu: "46", cm: "30" },
      ],
    },
  },
  {
    name: "Jordan",
    slug: "jordan",
    description:
      "Heritage basketball icons and retro Air Jordan silhouettes engineered for court history and streetwear.",
    sizeGuideJson: {
      unitNote: "Measurements follow official Jordan Brand Men's / Unisex sizing.",
      fitNotes: "Air Jordan 1 High & Low fit true to size; wide feet may go up 0.5 size.",
      rows: [
        { us: "6", uk: "5.5", eu: "38.5", cm: "24" },
        { us: "6.5", uk: "6", eu: "39", cm: "24.5" },
        { us: "7", uk: "6", eu: "40", cm: "25" },
        { us: "7.5", uk: "6.5", eu: "40.5", cm: "25.5" },
        { us: "8", uk: "7", eu: "41", cm: "26" },
        { us: "8.5", uk: "7.5", eu: "42", cm: "26.5" },
        { us: "9", uk: "8", eu: "42.5", cm: "27" },
        { us: "9.5", uk: "8.5", eu: "43", cm: "27.5" },
        { us: "10", uk: "9", eu: "44", cm: "28" },
        { us: "10.5", uk: "9.5", eu: "44.5", cm: "28.5" },
        { us: "11", uk: "10", eu: "45", cm: "29" },
        { us: "12", uk: "11", eu: "46", cm: "30" },
      ],
    },
  },
  {
    name: "Adidas",
    slug: "adidas",
    description:
      "Three-stripe terrace classics and modern icons including Samba, Gazelle, Spezial, and Campus.",
    sizeGuideJson: {
      unitNote: "Measurements follow official Adidas Originals EU fractional sizing.",
      fitNotes: "Samba OG and Gazelle Indoor have a sleek profile; consider +0.5 size for wider feet.",
      rows: [
        { us: "6", uk: "5.5", eu: "38 2/3", cm: "24" },
        { us: "6.5", uk: "6", eu: "39 1/3", cm: "24.5" },
        { us: "7", uk: "6.5", eu: "40", cm: "25" },
        { us: "7.5", uk: "7", eu: "40 2/3", cm: "25.5" },
        { us: "8", uk: "7.5", eu: "41 1/3", cm: "26" },
        { us: "8.5", uk: "8", eu: "42", cm: "26.5" },
        { us: "9", uk: "8.5", eu: "42 2/3", cm: "27" },
        { us: "9.5", uk: "9", eu: "43 1/3", cm: "27.5" },
        { us: "10", uk: "9.5", eu: "44", cm: "28" },
        { us: "10.5", uk: "10", eu: "44 2/3", cm: "28.5" },
        { us: "11", uk: "10.5", eu: "45 1/3", cm: "29" },
        { us: "12", uk: "11.5", eu: "46 2/3", cm: "30" },
      ],
    },
  },
  {
    name: "Puma",
    slug: "puma",
    description:
      "Motorsport-inspired low profiles and German terrace staples led by Speedcat and Palermo.",
    sizeGuideJson: {
      unitNote: "Measurements follow official Puma Unisex sizing.",
      fitNotes: "Speedcat OG has a snug, narrow motorsport cut — sizing up 0.5 is recommended for wide feet.",
      rows: [
        { us: "6", uk: "5", eu: "38", cm: "24" },
        { us: "6.5", uk: "5.5", eu: "38.5", cm: "24.5" },
        { us: "7", uk: "6", eu: "39", cm: "25" },
        { us: "7.5", uk: "6.5", eu: "40", cm: "25.5" },
        { us: "8", uk: "7", eu: "40.5", cm: "26" },
        { us: "8.5", uk: "7.5", eu: "41", cm: "26.5" },
        { us: "9", uk: "8", eu: "42", cm: "27" },
        { us: "9.5", uk: "8.5", eu: "42.5", cm: "27.5" },
        { us: "10", uk: "9", eu: "43", cm: "28" },
        { us: "10.5", uk: "9.5", eu: "44", cm: "28.5" },
        { us: "11", uk: "10", eu: "44.5", cm: "29" },
        { us: "12", uk: "11", eu: "46", cm: "30" },
      ],
    },
  },
  {
    name: "Reebok",
    slug: "reebok",
    description:
      "Timeless court heritage and minimalist vintage silhouettes anchored by the Club C 85.",
    sizeGuideJson: {
      unitNote: "Measurements follow official Reebok Classics Unisex sizing.",
      fitNotes: "Club C 85 Vintage fits true to size with soft garment leather that molds comfortably.",
      rows: [
        { us: "6", uk: "5", eu: "37.5", cm: "24" },
        { us: "6.5", uk: "5.5", eu: "38.5", cm: "24.5" },
        { us: "7", uk: "6", eu: "39", cm: "25" },
        { us: "7.5", uk: "6.5", eu: "40", cm: "25.5" },
        { us: "8", uk: "7", eu: "40.5", cm: "26" },
        { us: "8.5", uk: "7.5", eu: "41", cm: "26.5" },
        { us: "9", uk: "8", eu: "42", cm: "27" },
        { us: "9.5", uk: "8.5", eu: "42.5", cm: "27.5" },
        { us: "10", uk: "9", eu: "43", cm: "28" },
        { us: "10.5", uk: "9.5", eu: "44", cm: "28.5" },
        { us: "11", uk: "10", eu: "44.5", cm: "29" },
        { us: "12", uk: "11", eu: "45.5", cm: "30" },
      ],
    },
  },
  {
    name: "New Balance",
    slug: "new-balance",
    description:
      "Crafted comfort and retro runners from Boston — 550, 530, 1906R, 2002R, and 990 series.",
    sizeGuideJson: {
      unitNote: "Measurements follow official New Balance Standard (D) Unisex sizing.",
      fitNotes: "2002R and 550 generally fit true to size; 550 runs slightly narrow at the midfoot.",
      rows: [
        { us: "6", uk: "5.5", eu: "38.5", cm: "24" },
        { us: "6.5", uk: "6", eu: "39.5", cm: "24.5" },
        { us: "7", uk: "6.5", eu: "40", cm: "25" },
        { us: "7.5", uk: "7", eu: "40.5", cm: "25.5" },
        { us: "8", uk: "7.5", eu: "41.5", cm: "26" },
        { us: "8.5", uk: "8", eu: "42", cm: "26.5" },
        { us: "9", uk: "8.5", eu: "42.5", cm: "27" },
        { us: "9.5", uk: "9", eu: "43", cm: "27.5" },
        { us: "10", uk: "9.5", eu: "44", cm: "28" },
        { us: "10.5", uk: "10", eu: "44.5", cm: "28.5" },
        { us: "11", uk: "10.5", eu: "45", cm: "29" },
        { us: "12", uk: "11.5", eu: "46.5", cm: "30" },
      ],
    },
  },
  {
    name: "ASICS",
    slug: "asics",
    description:
      "Japanese technical running heritage reborn for contemporary street style — GEL-Kayano 14, GEL-NYC, and GT-2160.",
    sizeGuideJson: {
      unitNote: "Measurements follow official ASICS SportStyle Unisex sizing.",
      fitNotes: "GEL-Kayano 14 fits true to size with breathable mesh and supportive GEL cushioning.",
      rows: [
        { us: "6", uk: "5", eu: "39", cm: "24.5" },
        { us: "6.5", uk: "5.5", eu: "39.5", cm: "25" },
        { us: "7", uk: "6", eu: "40", cm: "25.25" },
        { us: "7.5", uk: "6.5", eu: "40.5", cm: "25.5" },
        { us: "8", uk: "7", eu: "41.5", cm: "26" },
        { us: "8.5", uk: "7.5", eu: "42", cm: "26.5" },
        { us: "9", uk: "8", eu: "42.5", cm: "27" },
        { us: "9.5", uk: "8.5", eu: "43.5", cm: "27.5" },
        { us: "10", uk: "9", eu: "44", cm: "28" },
        { us: "10.5", uk: "9.5", eu: "44.5", cm: "28.25" },
        { us: "11", uk: "10", eu: "45", cm: "28.5" },
        { us: "12", uk: "11", eu: "46.5", cm: "29.5" },
      ],
    },
  },
];

interface SeedVariantInput {
  sizeEu: string;
  sizeUs: string;
  sizeUk: string;
  sizeCm: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  availabilityType: AvailabilityType;
  poEtaDays?: number;
}

interface SeedProductInput {
  name: string;
  slug: string;
  sku: string;
  colorway: string;
  gender: Gender;
  description: string;
  brandSlug: string;
  categorySlug: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  imageUrl: string;
  imagePublicId: string;
  variants: SeedVariantInput[];
}

const PRODUCT_DATA: SeedProductInput[] = [
  {
    name: "Air Jordan 1 Retro High OG 'Chicago Lost & Found'",
    slug: "air-jordan-1-retro-high-og-chicago-lost-and-found",
    sku: "DZ5485-612",
    colorway: "Varsity Red / Black / Sail / Muslin",
    gender: Gender.MEN,
    description:
      "The Air Jordan 1 Retro High OG 'Lost & Found' revives the legendary 1985 Chicago colorway with vintage cracked leather overlays, pre-yellowed Sail midsole, and aged packaging details. 100% authentic and verified by SoleCraft Legit Check.",
    brandSlug: "jordan",
    categorySlug: "air-jordan-1",
    isFeatured: true,
    isBestSeller: true,
    imageUrl: "/images/stitch/prod-aj1-high.webp",
    imagePublicId: "solecraft/aj1-chicago-lost-found",
    variants: [
      { sizeEu: "40", sizeUs: "7", sizeUk: "6", sizeCm: "25", price: 6299000, stock: 2, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "41", sizeUs: "8", sizeUk: "7", sizeCm: "26", price: 6599000, stock: 3, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "42", sizeUs: "8.5", sizeUk: "7.5", sizeCm: "26.5", price: 6899000, stock: 4, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "43", sizeUs: "9.5", sizeUk: "8.5", sizeCm: "27.5", price: 7199000, stock: 2, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "44", sizeUs: "10", sizeUk: "9", sizeCm: "28", price: 7399000, stock: 5, availabilityType: AvailabilityType.PRE_ORDER, poEtaDays: 10 },
      { sizeEu: "45", sizeUs: "11", sizeUk: "10", sizeCm: "29", price: 7599000, stock: 3, availabilityType: AvailabilityType.PRE_ORDER, poEtaDays: 14 },
    ],
  },
  {
    name: "Air Jordan 1 Retro Low OG 'Mocha'",
    slug: "air-jordan-1-retro-low-og-mocha",
    sku: "CZ0790-102",
    colorway: "White / Black / Palomino",
    gender: Gender.UNISEX,
    description:
      "Drawing inspiration from the beloved 2020 High release, the Air Jordan 1 Low OG 'Mocha' pairs crisp white leather with rich Palomino nubuck heel panels and classic black Swoosh detailing.",
    brandSlug: "jordan",
    categorySlug: "air-jordan-1",
    isFeatured: false,
    isBestSeller: true,
    imageUrl: "/images/stitch/pdp-mocha-side.webp",
    imagePublicId: "solecraft/aj1-low-mocha",
    variants: [
      { sizeEu: "39", sizeUs: "6.5", sizeUk: "6", sizeCm: "24.5", price: 2499000, compareAtPrice: 2899000, stock: 4, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "40.5", sizeUs: "7.5", sizeUk: "6.5", sizeCm: "25.5", price: 2599000, stock: 5, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "42", sizeUs: "8.5", sizeUk: "7.5", sizeCm: "26.5", price: 2799000, stock: 6, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "43", sizeUs: "9.5", sizeUk: "8.5", sizeCm: "27.5", price: 2899000, stock: 3, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "44", sizeUs: "10", sizeUk: "9", sizeCm: "28", price: 2999000, stock: 4, availabilityType: AvailabilityType.PRE_ORDER, poEtaDays: 7 },
    ],
  },
  {
    name: "Nike Dunk Low Retro 'White Black Panda'",
    slug: "nike-dunk-low-retro-white-black-panda",
    sku: "DD1391-100",
    colorway: "White / Black",
    gender: Gender.UNISEX,
    description:
      "An everyday rotation essential. The Nike Dunk Low Retro 'Panda' pairs clean two-tone leather color blocking with padded low-cut collar comfort and heritage basketball traction.",
    brandSlug: "nike",
    categorySlug: "dunk",
    isFeatured: false,
    isBestSeller: true,
    imageUrl: "/images/stitch/prod-dunk-sail.webp",
    imagePublicId: "solecraft/nike-dunk-low-panda",
    variants: [
      { sizeEu: "38.5", sizeUs: "6", sizeUk: "5.5", sizeCm: "24", price: 1599000, compareAtPrice: 1999000, stock: 8, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "40", sizeUs: "7", sizeUk: "6", sizeCm: "25", price: 1649000, compareAtPrice: 1999000, stock: 10, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "41", sizeUs: "8", sizeUk: "7", sizeCm: "26", price: 1699000, compareAtPrice: 2099000, stock: 7, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "42.5", sizeUs: "9", sizeUk: "8", sizeCm: "27", price: 1799000, compareAtPrice: 2149000, stock: 9, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "44", sizeUs: "10", sizeUk: "9", sizeCm: "28", price: 1849000, stock: 5, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "45", sizeUs: "11", sizeUk: "10", sizeCm: "29", price: 1899000, stock: 4, availabilityType: AvailabilityType.PRE_ORDER, poEtaDays: 7 },
    ],
  },
  {
    name: "Nike Dunk Low 'Grey Fog'",
    slug: "nike-dunk-low-grey-fog",
    sku: "DD1391-103",
    colorway: "White / Grey Fog",
    gender: Gender.UNISEX,
    description:
      "Minimalist, clean, and effortless to style. The Nike Dunk Low 'Grey Fog' combines smooth white leather underlays with soft Grey Fog overlays and matching outsole.",
    brandSlug: "nike",
    categorySlug: "dunk",
    isFeatured: false,
    isBestSeller: false,
    imageUrl: "/images/stitch/prod-dunk-sail.webp",
    imagePublicId: "solecraft/nike-dunk-low-grey-fog",
    variants: [
      { sizeEu: "39", sizeUs: "6.5", sizeUk: "6", sizeCm: "24.5", price: 1799000, stock: 4, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "41", sizeUs: "8", sizeUk: "7", sizeCm: "26", price: 1899000, stock: 5, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "42", sizeUs: "8.5", sizeUk: "7.5", sizeCm: "26.5", price: 1949000, stock: 3, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "43", sizeUs: "9.5", sizeUk: "8.5", sizeCm: "27.5", price: 2049000, stock: 5, availabilityType: AvailabilityType.PRE_ORDER, poEtaDays: 10 },
    ],
  },
  {
    name: "Nike Air Force 1 '07 'Triple White'",
    slug: "nike-air-force-1-07-triple-white",
    sku: "CW2288-111",
    colorway: "White / White",
    gender: Gender.UNISEX,
    description:
      "The timeless Nike Air Force 1 '07 in crisp Triple White features stitched leather overlays, perforated toe box, and encapsulated Air cushioning for all-day street comfort.",
    brandSlug: "nike",
    categorySlug: "air-force-1",
    isFeatured: false,
    isBestSeller: true,
    imageUrl: "/images/stitch/cat-nike.webp",
    imagePublicId: "solecraft/nike-af1-triple-white",
    variants: [
      { sizeEu: "38.5", sizeUs: "6", sizeUk: "5.5", sizeCm: "24", price: 1499000, compareAtPrice: 1729000, stock: 12, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "40", sizeUs: "7", sizeUk: "6", sizeCm: "25", price: 1549000, compareAtPrice: 1729000, stock: 10, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "42", sizeUs: "8.5", sizeUk: "7.5", sizeCm: "26.5", price: 1599000, compareAtPrice: 1729000, stock: 15, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "43", sizeUs: "9.5", sizeUk: "8.5", sizeCm: "27.5", price: 1599000, compareAtPrice: 1729000, stock: 9, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "44.5", sizeUs: "10.5", sizeUk: "9.5", sizeCm: "28.5", price: 1649000, stock: 6, availabilityType: AvailabilityType.READY_STOCK },
    ],
  },
  {
    name: "Adidas Samba OG 'Cloud White Core Black'",
    slug: "adidas-samba-og-cloud-white-core-black",
    sku: "B75806",
    colorway: "Cloud White / Core Black / Clear Granite",
    gender: Gender.UNISEX,
    description:
      "Born on indoor football pitches in the 1950s, the Adidas Samba OG features full-grain white leather, grey suede T-toe overlay, serrated black 3-Stripes, and a classic gum rubber sole.",
    brandSlug: "adidas",
    categorySlug: "samba",
    isFeatured: true,
    isBestSeller: true,
    imageUrl: "/images/stitch/prod-adidas-samba.webp",
    imagePublicId: "solecraft/adidas-samba-og-white",
    variants: [
      { sizeEu: "38 2/3", sizeUs: "6", sizeUk: "5.5", sizeCm: "24", price: 1899000, compareAtPrice: 2200000, stock: 7, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "40", sizeUs: "7", sizeUk: "6.5", sizeCm: "25", price: 1999000, compareAtPrice: 2200000, stock: 9, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "41 1/3", sizeUs: "8", sizeUk: "7.5", sizeCm: "26", price: 2099000, stock: 8, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "42 2/3", sizeUs: "9", sizeUk: "8.5", sizeCm: "27", price: 2199000, stock: 6, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "44", sizeUs: "10", sizeUk: "9.5", sizeCm: "28", price: 2249000, stock: 5, availabilityType: AvailabilityType.PRE_ORDER, poEtaDays: 7 },
    ],
  },
  {
    name: "Adidas Gazelle Indoor 'Scarlet Gum'",
    slug: "adidas-gazelle-indoor-scarlet-gum",
    sku: "H06261",
    colorway: "Scarlet / Cloud White / Gum",
    gender: Gender.WOMEN,
    description:
      "Vibrant scarlet suede meets a translucent wrap-around gum outsole on the Adidas Gazelle Indoor — an effortless pop of terrace heritage for contemporary outfits.",
    brandSlug: "adidas",
    categorySlug: "campus-gazelle",
    isFeatured: true,
    isBestSeller: false,
    imageUrl: "/images/stitch/prod-adidas-gazelle.webp",
    imagePublicId: "solecraft/adidas-gazelle-indoor-scarlet",
    variants: [
      { sizeEu: "38 2/3", sizeUs: "6", sizeUk: "5.5", sizeCm: "24", price: 2099000, stock: 4, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "39 1/3", sizeUs: "6.5", sizeUk: "6", sizeCm: "24.5", price: 2149000, stock: 5, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "40", sizeUs: "7", sizeUk: "6.5", sizeCm: "25", price: 2199000, stock: 3, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "41 1/3", sizeUs: "8", sizeUk: "7.5", sizeCm: "26", price: 2299000, stock: 4, availabilityType: AvailabilityType.PRE_ORDER, poEtaDays: 10 },
    ],
  },
  {
    name: "New Balance 550 'White Green'",
    slug: "new-balance-550-white-green",
    sku: "BB550WT1",
    colorway: "White / Varsity Green",
    gender: Gender.UNISEX,
    description:
      "Originally debuted in 1989 as a low-top basketball sneaker, the New Balance 550 'White Green' pairs perforated leather panels with varsity green accents and vintage off-white touches.",
    brandSlug: "new-balance",
    categorySlug: "550-530",
    isFeatured: false,
    isBestSeller: true,
    imageUrl: "/images/stitch/prod-nb-550.webp",
    imagePublicId: "solecraft/nb-550-white-green",
    variants: [
      { sizeEu: "39.5", sizeUs: "6.5", sizeUk: "6", sizeCm: "24.5", price: 1649000, compareAtPrice: 2099000, stock: 5, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "41.5", sizeUs: "8", sizeUk: "7.5", sizeCm: "26", price: 1699000, compareAtPrice: 2099000, stock: 6, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "42.5", sizeUs: "9", sizeUk: "8.5", sizeCm: "27", price: 1749000, compareAtPrice: 2099000, stock: 4, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "44", sizeUs: "10", sizeUk: "9.5", sizeCm: "28", price: 1849000, stock: 3, availabilityType: AvailabilityType.PRE_ORDER, poEtaDays: 10 },
    ],
  },
  {
    name: "New Balance 2002R Protection Pack 'Rain Cloud'",
    slug: "new-balance-2002r-protection-pack-rain-cloud",
    sku: "M2002RDA",
    colorway: "Rain Cloud / Magnet / Vintage Grey",
    gender: Gender.UNISEX,
    description:
      "The coveted 'Refined Future' Protection Pack 2002R features deconstructed jagged suede overlays in layered grey tones over breathable mesh and ABZORB + N-ergy cushioning.",
    brandSlug: "new-balance",
    categorySlug: "990-2002r",
    isFeatured: true,
    isBestSeller: true,
    imageUrl: "/images/stitch/prod-nb-2002r.webp",
    imagePublicId: "solecraft/nb-2002r-rain-cloud",
    variants: [
      { sizeEu: "40.5", sizeUs: "7.5", sizeUk: "7", sizeCm: "25.5", price: 3299000, stock: 2, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "42", sizeUs: "8.5", sizeUk: "8", sizeCm: "26.5", price: 3499000, stock: 3, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "43", sizeUs: "9.5", sizeUk: "9", sizeCm: "27.5", price: 3699000, stock: 4, availabilityType: AvailabilityType.PRE_ORDER, poEtaDays: 12 },
      { sizeEu: "44", sizeUs: "10", sizeUk: "9.5", sizeCm: "28", price: 3799000, stock: 4, availabilityType: AvailabilityType.PRE_ORDER, poEtaDays: 14 },
    ],
  },
  {
    name: "ASICS GEL-Kayano 14 'Cream Black Metallic Plum'",
    slug: "asics-gel-kayano-14-cream-black-metallic-plum",
    sku: "1201A019-108",
    colorway: "Cream / Black / Metallic Plum",
    gender: Gender.UNISEX,
    description:
      "Channeling late-2000s technical runner aesthetics, the ASICS GEL-Kayano 14 pairs open cream mesh with metallic overlays, TRUSSTIC support, and signature visible GEL heel units.",
    brandSlug: "asics",
    categorySlug: "gel-series",
    isFeatured: true,
    isBestSeller: true,
    imageUrl: "/images/stitch/prod-asics-kayano14.webp",
    imagePublicId: "solecraft/asics-gel-kayano-14-cream-black",
    variants: [
      { sizeEu: "40", sizeUs: "7", sizeUk: "6", sizeCm: "25.25", price: 3199000, stock: 3, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "41.5", sizeUs: "8", sizeUk: "7", sizeCm: "26", price: 3399000, stock: 4, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "42.5", sizeUs: "9", sizeUk: "8", sizeCm: "27", price: 3599000, stock: 5, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "43.5", sizeUs: "9.5", sizeUk: "8.5", sizeCm: "27.5", price: 3699000, stock: 3, availabilityType: AvailabilityType.PRE_ORDER, poEtaDays: 10 },
      { sizeEu: "44.5", sizeUs: "10.5", sizeUk: "9.5", sizeCm: "28.25", price: 3799000, stock: 2, availabilityType: AvailabilityType.PRE_ORDER, poEtaDays: 14 },
    ],
  },
  {
    name: "Puma Speedcat OG 'For All Time Red'",
    slug: "puma-speedcat-og-for-all-time-red",
    sku: "398846-02",
    colorway: "For All Time Red / Puma White",
    gender: Gender.UNISEX,
    description:
      "Revived directly from Formula 1 paddock heritage, the Puma Speedcat OG sports buttery red suede, crisp white Formstrip, gold foil branding, and an ultra-sleek low-profile tire-tread outsole.",
    brandSlug: "puma",
    categorySlug: "speedcat-palermo",
    isFeatured: true,
    isBestSeller: false,
    imageUrl: "/images/stitch/prod-puma-runner.webp",
    imagePublicId: "solecraft/puma-speedcat-og-red",
    variants: [
      { sizeEu: "38.5", sizeUs: "6.5", sizeUk: "5.5", sizeCm: "24.5", price: 2199000, stock: 5, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "40", sizeUs: "7.5", sizeUk: "6.5", sizeCm: "25.5", price: 2249000, stock: 6, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "41", sizeUs: "8.5", sizeUk: "7.5", sizeCm: "26.5", price: 2299000, stock: 4, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "42.5", sizeUs: "9.5", sizeUk: "8.5", sizeCm: "27.5", price: 2399000, stock: 5, availabilityType: AvailabilityType.PRE_ORDER, poEtaDays: 7 },
    ],
  },
  {
    name: "Reebok Club C 85 Vintage 'Chalk Glen Green'",
    slug: "reebok-club-c-85-vintage-chalk-glen-green",
    sku: "DV6434",
    colorway: "Chalk / Paperwhite / Glen Green",
    gender: Gender.UNISEX,
    description:
      "Understated 1980s court perfection. Built with supple Chalk garment leather, terry-lined collar, and signature green Reebok window box logo for versatile daily wear.",
    brandSlug: "reebok",
    categorySlug: "club-c",
    isFeatured: false,
    isBestSeller: false,
    imageUrl: "/images/stitch/cat-lifestyle.webp",
    imagePublicId: "solecraft/reebok-club-c-85-vintage",
    variants: [
      { sizeEu: "39", sizeUs: "7", sizeUk: "6", sizeCm: "25", price: 1299000, compareAtPrice: 1599000, stock: 6, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "40.5", sizeUs: "8", sizeUk: "7", sizeCm: "26", price: 1349000, compareAtPrice: 1599000, stock: 8, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "42", sizeUs: "9", sizeUk: "8", sizeCm: "27", price: 1399000, compareAtPrice: 1599000, stock: 7, availabilityType: AvailabilityType.READY_STOCK },
      { sizeEu: "43", sizeUs: "10", sizeUk: "9", sizeCm: "28", price: 1449000, compareAtPrice: 1599000, stock: 5, availabilityType: AvailabilityType.READY_STOCK },
    ],
  },
];

async function seedUsers() {
  const configuredAdminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
  if (process.env.NODE_ENV === "production" && !configuredAdminPassword) {
    throw new Error(
      "SEED_ADMIN_PASSWORD must be explicitly set when running seed in production."
    );
  }
  const adminPassword = configuredAdminPassword || "AdminSoleCraft123!";
  const adminPasswordHash = await hashPassword(adminPassword);
  const customerPasswordHash = await hashPassword("CustomerSoleCraft123!");

  const admin = await prisma.user.upsert({
    where: { email: "admin@solecraft.id" },
    update: {
      name: "SoleCraft Admin",
      role: UserRole.ADMIN,
      emailVerified: true,
    },
    create: {
      id: "user-admin-solecraft",
      name: "SoleCraft Admin",
      email: "admin@solecraft.id",
      emailVerified: true,
      role: UserRole.ADMIN,
      phone: "+628111000222",
    },
  });

  await prisma.account.upsert({
    where: { id: "account-admin-solecraft" },
    update: {
      password: adminPasswordHash,
      userId: admin.id,
      accountId: admin.id,
    },
    create: {
      id: "account-admin-solecraft",
      accountId: admin.id,
      providerId: "credential",
      userId: admin.id,
      password: adminPasswordHash,
    },
  });

  const customer = await prisma.user.upsert({
    where: { email: "customer@solecraft.id" },
    update: {
      name: "Raka Pratama",
      role: UserRole.CUSTOMER,
      emailVerified: true,
    },
    create: {
      id: "user-customer-solecraft",
      name: "Raka Pratama",
      email: "customer@solecraft.id",
      emailVerified: true,
      role: UserRole.CUSTOMER,
      phone: "+6281234567890",
    },
  });

  await prisma.account.upsert({
    where: { id: "account-customer-solecraft" },
    update: {
      password: customerPasswordHash,
      userId: customer.id,
      accountId: customer.id,
    },
    create: {
      id: "account-customer-solecraft",
      accountId: customer.id,
      providerId: "credential",
      userId: customer.id,
      password: customerPasswordHash,
    },
  });

  // Seed default shipping address for customer
  const existingAddress = await prisma.address.findFirst({
    where: { userId: customer.id, isDefault: true },
  });

  if (!existingAddress) {
    await prisma.address.create({
      data: {
        userId: customer.id,
        label: "Home",
        recipientName: "Raka Pratama",
        phone: "+6281234567890",
        streetAddress: "Jl. Senopati No. 48, Kebayoran Baru",
        city: "Jakarta Selatan",
        province: "DKI Jakarta",
        postalCode: "12190",
        notes: "Leave with security if unavailable",
        isDefault: true,
      },
    });
  }

  return { admin, customer };
}

async function seedBrands() {
  const brandMap = new Map<string, string>();

  for (const brand of BRAND_DATA) {
    const record = await prisma.brand.upsert({
      where: { slug: brand.slug },
      update: {
        name: brand.name,
        description: brand.description,
        sizeGuideJson: brand.sizeGuideJson as unknown as object,
      },
      create: {
        name: brand.name,
        slug: brand.slug,
        description: brand.description,
        sizeGuideJson: brand.sizeGuideJson as unknown as object,
      },
    });
    brandMap.set(brand.slug, record.id);
  }

  return brandMap;
}

async function seedCategories() {
  const categoryMap = new Map<string, string>();

  const parentCategories = [
    { name: "Lifestyle", slug: "lifestyle", description: "Everyday iconic streetwear sneakers." },
    { name: "Basketball", slug: "basketball", description: "Court legends and retro high-tops." },
    { name: "Running", slug: "running", description: "Technical runners and archival sportstyle." },
    { name: "Retro Classics", slug: "retro-classics", description: "Terrace, court, and vintage silhouettes." },
  ];

  for (const cat of parentCategories) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description },
      create: cat,
    });
    categoryMap.set(cat.slug, record.id);
  }

  const silhouetteCategories = [
    { name: "Air Jordan 1", slug: "air-jordan-1", parentSlug: "basketball" },
    { name: "Dunk", slug: "dunk", parentSlug: "lifestyle" },
    { name: "Air Force 1", slug: "air-force-1", parentSlug: "lifestyle" },
    { name: "Samba", slug: "samba", parentSlug: "retro-classics" },
    { name: "Campus & Gazelle", slug: "campus-gazelle", parentSlug: "retro-classics" },
    { name: "550 & 530", slug: "550-530", parentSlug: "lifestyle" },
    { name: "990 & 2002R", slug: "990-2002r", parentSlug: "running" },
    { name: "GEL-Kayano & GEL-NYC", slug: "gel-series", parentSlug: "running" },
    { name: "Speedcat & Palermo", slug: "speedcat-palermo", parentSlug: "retro-classics" },
    { name: "Club C", slug: "club-c", parentSlug: "retro-classics" },
  ];

  for (const sil of silhouetteCategories) {
    const parentId = categoryMap.get(sil.parentSlug) ?? null;
    const record = await prisma.category.upsert({
      where: { slug: sil.slug },
      update: { name: sil.name, parentId },
      create: {
        name: sil.name,
        slug: sil.slug,
        parentId,
      },
    });
    categoryMap.set(sil.slug, record.id);
  }

  return categoryMap;
}

async function seedProducts(
  brandMap: Map<string, string>,
  categoryMap: Map<string, string>
) {
  for (const item of PRODUCT_DATA) {
    const brandId = brandMap.get(item.brandSlug);
    const categoryId = categoryMap.get(item.categorySlug);

    if (!brandId || !categoryId) {
      throw new Error(
        `Missing brand (${item.brandSlug}) or category (${item.categorySlug}) for product ${item.sku}`
      );
    }

    const product = await prisma.product.upsert({
      where: { sku: item.sku },
      update: {
        name: item.name,
        slug: item.slug,
        colorway: item.colorway,
        gender: item.gender,
        description: item.description,
        brandId,
        categoryId,
        isFeatured: item.isFeatured,
        isBestSeller: item.isBestSeller,
        isActive: true,
      },
      create: {
        name: item.name,
        slug: item.slug,
        sku: item.sku,
        colorway: item.colorway,
        gender: item.gender,
        description: item.description,
        brandId,
        categoryId,
        isFeatured: item.isFeatured,
        isBestSeller: item.isBestSeller,
        isActive: true,
      },
    });

    // Upsert primary product image (also replace legacy demo placeholder URLs)
    const existingImage = await prisma.productImage.findFirst({
      where: { productId: product.id, isPrimary: true },
    });

    if (!existingImage) {
      await prisma.productImage.create({
        data: {
          productId: product.id,
          url: item.imageUrl,
          publicId: item.imagePublicId,
          altText: item.name,
          sortOrder: 0,
          isPrimary: true,
        },
      });
    } else if (existingImage.url.includes("res.cloudinary.com/demo/")) {
      await prisma.productImage.update({
        where: { id: existingImage.id },
        data: { url: item.imageUrl },
      });
    }

    // Upsert per-size variants
    for (const v of item.variants) {
      const normalizedSizeCode = v.sizeEu.replace(/[^a-zA-Z0-9]/g, "");
      const skuVariant = `${item.sku}-EU${normalizedSizeCode}`;

      await prisma.productVariant.upsert({
        where: { skuVariant },
        update: {
          sizeEu: v.sizeEu,
          sizeUs: v.sizeUs,
          sizeUk: v.sizeUk,
          sizeCm: v.sizeCm,
          price: v.price,
          compareAtPrice: v.compareAtPrice ?? null,
          stock: v.stock,
          availabilityType: v.availabilityType,
          poEtaDays: v.poEtaDays ?? null,
        },
        create: {
          productId: product.id,
          sizeEu: v.sizeEu,
          sizeUs: v.sizeUs,
          sizeUk: v.sizeUk,
          sizeCm: v.sizeCm,
          skuVariant,
          price: v.price,
          compareAtPrice: v.compareAtPrice ?? null,
          stock: v.stock,
          availabilityType: v.availabilityType,
          poEtaDays: v.poEtaDays ?? null,
        },
      });
    }
  }
}

async function seedVouchers() {
  const now = new Date();
  const nextYear = new Date(now);
  nextYear.setFullYear(nextYear.getFullYear() + 1);

  const vouchers = [
    {
      code: "SOLECRAFT10",
      description: "Diskon 10% hingga Rp 350.000 untuk semua koleksi sneaker (min. belanja Rp 1.500.000).",
      discountType: DiscountType.PERCENTAGE,
      discountValue: 10,
      minPurchase: 1500000,
      maxDiscount: 350000,
      quota: 100,
      startsAt: now,
      expiresAt: nextYear,
      isActive: true,
    },
    {
      code: "WELCOME150K",
      description: "Potongan langsung Rp 150.000 untuk pembelian pertama di SoleCraft (min. belanja Rp 1.000.000).",
      discountType: DiscountType.FIXED,
      discountValue: 150000,
      minPurchase: 1000000,
      maxDiscount: null,
      quota: 200,
      startsAt: now,
      expiresAt: nextYear,
      isActive: true,
    },
    {
      code: "STEALDEAL250K",
      description: "Extra potongan Rp 250.000 untuk transaksi minimal Rp 2.500.000.",
      discountType: DiscountType.FIXED,
      discountValue: 250000,
      minPurchase: 2500000,
      maxDiscount: null,
      quota: 50,
      startsAt: now,
      expiresAt: nextYear,
      isActive: true,
    },
    {
      code: "FREESHIP50K",
      description: "Subsidi ongkir Rp 50.000 ke seluruh Indonesia (min. belanja Rp 500.000).",
      discountType: DiscountType.FIXED,
      discountValue: 50000,
      minPurchase: 500000,
      maxDiscount: null,
      quota: 300,
      startsAt: now,
      expiresAt: nextYear,
      isActive: true,
    },
  ];

  for (const voucher of vouchers) {
    await prisma.voucher.upsert({
      where: { code: voucher.code },
      update: {
        description: voucher.description,
        discountType: voucher.discountType,
        discountValue: voucher.discountValue,
        minPurchase: voucher.minPurchase,
        maxDiscount: voucher.maxDiscount,
        quota: voucher.quota,
        expiresAt: voucher.expiresAt,
        isActive: voucher.isActive,
      },
      create: voucher,
    });
  }
}

async function seedBanners() {
  const existingCount = await prisma.banner.count();
  if (existingCount > 0) return;

  await prisma.banner.createMany({
    data: [
      {
        title: "Curated Grails. 100% Verified Authentic.",
        subtitle:
          "Every pair passes our multi-point Legit Check before shipping. Ready Stock & Pre-Order from global partners.",
        badgeText: "NEW SEASON DROP",
        ctaLabel: "Shop New Arrivals",
        ctaHref: "/products?sort=newest",
        imageUrl: "/images/stitch/hero-1.webp",
        publicId: "solecraft/hero-grails-banner",
        placement: "HERO",
        sortOrder: 0,
        isActive: true,
      },
      {
        title: "Steal Deals Under Rp 2 Juta",
        subtitle:
          "Limited ready-stock pairs at below-market boutique pricing. Grab your size before it sells out.",
        badgeText: "STEAL DEAL",
        ctaLabel: "Explore Steal Deals",
        ctaHref: "/collections/steal-deal",
        imageUrl: "/images/stitch/collection-neutral.webp",
        publicId: "solecraft/promo-steal-deal",
        placement: "PROMO_STRIP",
        sortOrder: 1,
        isActive: true,
      },
    ],
  });
}

async function main() {
  console.log("Seeding SoleCraft database...");

  const { admin, customer } = await seedUsers();
  console.log(`Seeded users: ${admin.email} (ADMIN), ${customer.email} (CUSTOMER)`);

  const brandMap = await seedBrands();
  console.log(`Seeded ${brandMap.size} sneaker brands with size guides.`);

  const categoryMap = await seedCategories();
  console.log(`Seeded ${categoryMap.size} categories & silhouettes.`);

  await seedProducts(brandMap, categoryMap);
  console.log(`Seeded ${PRODUCT_DATA.length} sneakers with per-size variants.`);

  await seedVouchers();
  console.log("Seeded promo vouchers.");

  await seedBanners();
  console.log("Seeded homepage banners.");

  console.log("SoleCraft seeding completed successfully!");
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

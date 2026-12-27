import { describe, expect, it } from "vitest";
import { createReturnRequestSchema } from "@/shared/schemas/return.schema";
import { createReviewSchema } from "@/shared/schemas/review.schema";

describe("Return & Review URL Security Validation", () => {
  const baseReturn = {
    orderId: "ord_123",
    type: "SIZE_EXCHANGE" as const,
    reason: "Ukuran sedikit kekecilan, sepatu masih deadstock dan segel utuh.",
    requestedSizeEu: "43",
  };

  const baseReview = {
    orderId: "ord_123",
    productId: "prod_123",
    rating: 5,
    comment: "Sepatu 100% original, double-box aman, dan pengiriman sangat cepat!",
  };

  it("rejects javascript:, data:, and invalid strings on createReturnRequestSchema.evidenceImageUrl", () => {
    expect(
      createReturnRequestSchema.safeParse({
        ...baseReturn,
        evidenceImageUrl: "javascript:alert(1)",
      }).success
    ).toBe(false);

    expect(
      createReturnRequestSchema.safeParse({
        ...baseReturn,
        evidenceImageUrl: "data:text/html,<script>alert(1)</script>",
      }).success
    ).toBe(false);

    expect(
      createReturnRequestSchema.safeParse({
        ...baseReturn,
        evidenceImageUrl: "not-a-valid-url",
      }).success
    ).toBe(false);
  });

  it("accepts valid https:// Cloudinary URLs and empty values on createReturnRequestSchema", () => {
    expect(
      createReturnRequestSchema.safeParse({
        ...baseReturn,
        evidenceImageUrl:
          "https://res.cloudinary.com/solecraft/image/upload/v1/returns/unboxing.webp",
      }).success
    ).toBe(true);

    expect(
      createReturnRequestSchema.safeParse({
        ...baseReturn,
        evidenceImageUrl: "",
      }).success
    ).toBe(true);
  });

  it("rejects javascript:, data:, and invalid strings on createReviewSchema.photoUrl", () => {
    expect(
      createReviewSchema.safeParse({
        ...baseReview,
        photoUrl: "javascript:alert(1)",
      }).success
    ).toBe(false);

    expect(
      createReviewSchema.safeParse({
        ...baseReview,
        photoUrl: "data:image/svg+xml,<svg onload=alert(1)>",
      }).success
    ).toBe(false);

    expect(
      createReviewSchema.safeParse({
        ...baseReview,
        photoUrl: "random-string-without-protocol",
      }).success
    ).toBe(false);
  });

  it("accepts valid https:// Cloudinary URLs and empty values on createReviewSchema", () => {
    expect(
      createReviewSchema.safeParse({
        ...baseReview,
        photoUrl:
          "https://res.cloudinary.com/solecraft/image/upload/v1/reviews/pair.webp",
      }).success
    ).toBe(true);

    expect(
      createReviewSchema.safeParse({
        ...baseReview,
        photoUrl: null,
      }).success
    ).toBe(true);
  });
});

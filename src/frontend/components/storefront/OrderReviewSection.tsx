"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Star } from "lucide-react";
import { createVerifiedReviewAction } from "@/app/actions/review.actions";
import {
  CustomerImageUploader,
  type UploadedCustomerPhoto,
} from "./CustomerImageUploader";
import { cn } from "@/frontend/lib/utils";

export interface ReviewableOrderProduct {
  productId: string;
  productName: string;
  sku: string;
  sizeEu: string;
  existingReview?: {
    rating: number;
    comment: string;
  } | null;
}

interface OrderReviewSectionProps {
  orderId: string;
  orderStatus: string;
  products: ReviewableOrderProduct[];
}

export function OrderReviewSection({
  orderId,
  orderStatus,
  products,
}: OrderReviewSectionProps) {
  const router = useRouter();
  const [activeProductId, setActiveProductId] = React.useState<string | null>(
    null
  );
  const [rating, setRating] = React.useState(5);
  const [comment, setComment] = React.useState("");
  const [reviewPhoto, setReviewPhoto] =
    React.useState<UploadedCustomerPhoto | null>(null);
  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [submittedIds, setSubmittedIds] = React.useState<
    Record<string, boolean>
  >({});

  if (orderStatus !== "DELIVERED" || products.length === 0) {
    return null;
  }

  function openForm(productId: string) {
    setActiveProductId(productId);
    setRating(5);
    setComment("");
    setReviewPhoto(null);
    setError(null);
  }

  function handleSubmit(e: React.FormEvent, productId: string) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await createVerifiedReviewAction({
        orderId,
        productId,
        rating,
        comment,
        photoUrl: reviewPhoto?.url ?? null,
        photoPublicId: reviewPhoto?.publicId || null,
      });

      if (!res.ok) {
        setError(res.error ?? "Gagal mengirim ulasan.");
        return;
      }

      setSubmittedIds((prev) => ({ ...prev, [productId]: true }));
      setActiveProductId(null);
      setReviewPhoto(null);
      router.refresh();
    });
  }

  return (
    <section className="rounded-[8px] border border-border bg-background p-4 lg:p-6">
      <div className="mb-4 flex items-start gap-2 border-b border-border pb-3.5 sm:items-center lg:pb-4">
        <Star
          className="mt-0.5 h-4 w-4 shrink-0 fill-rating stroke-[1.5] text-rating sm:mt-0"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <h3 className="font-display text-[15px] font-semibold text-foreground lg:text-base">
            Tulis Ulasan Pembeli Terverifikasi
          </h3>
          <p className="text-xs text-muted-foreground">
            Bagikan pengalaman Anda mengenai kualitas, keaslian, dan fitting
            sneaker yang telah diterima.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3.5 lg:gap-4">
        {products.map((item) => {
          const alreadyReviewed =
            Boolean(item.existingReview) || Boolean(submittedIds[item.productId]);
          const isOpen = activeProductId === item.productId;

          return (
            <div
              key={item.productId}
              className="rounded-[6px] border border-border bg-background-alt p-3.5 lg:p-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">
                    {item.productName}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    SKU: {item.sku} · EU {item.sizeEu}
                  </p>
                </div>

                {alreadyReviewed ? (
                  <span className="inline-flex w-fit items-center gap-1 rounded-full border border-badge-ready-border bg-badge-ready-bg px-3 py-1 text-xs font-semibold text-badge-ready-fg">
                    <Check className="h-3.5 w-3.5" />
                    <span>Sudah Diulas</span>
                  </span>
                ) : (
                  !isOpen && (
                    <button
                      type="button"
                      onClick={() => openForm(item.productId)}
                      className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[4px] bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover sm:h-9 sm:min-h-0 sm:w-auto"
                    >
                      Tulis Ulasan
                    </button>
                  )
                )}
              </div>

              {item.existingReview && (
                <div className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">
                  <div className="flex items-center gap-0.5 text-rating">
                    {Array.from({ length: item.existingReview.rating }).map(
                      (_, idx) => (
                        <Star
                          key={idx}
                          className="h-3.5 w-3.5 fill-rating stroke-[1.5]"
                        />
                      )
                    )}
                  </div>
                  <p className="mt-1.5 text-foreground">
                    {item.existingReview.comment}
                  </p>
                </div>
              )}

              {isOpen && !alreadyReviewed && (
                <form
                  onSubmit={(e) => handleSubmit(e, item.productId)}
                  className="mt-4 flex flex-col gap-3 border-t border-border pt-4"
                >
                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-foreground">
                      Penilaian Anda
                    </span>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          aria-label={`${star} bintang`}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:h-9 lg:w-9"
                        >
                          <Star
                            className={cn(
                              "h-6 w-6 stroke-[1.5] transition-colors",
                              star <= rating
                                ? "fill-rating text-rating"
                                : "text-border"
                            )}
                          />
                        </button>
                      ))}
                      <span className="ml-2 text-xs font-semibold text-foreground tabular-nums">
                        {rating} / 5
                      </span>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`review-comment-${item.productId}`}
                      className="mb-1.5 block text-xs font-medium text-foreground"
                    >
                      Ulasan Anda
                    </label>
                    <textarea
                      id={`review-comment-${item.productId}`}
                      rows={3}
                      required
                      minLength={10}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Ceritakan kualitas bahan, kondisi kotak, kecepatan pengiriman, dan ukuran (true to size / upsize)..."
                      className="w-full rounded-[4px] border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>

                  <CustomerImageUploader
                    folder="solecraft/reviews"
                    orderId={orderId}
                    value={reviewPhoto}
                    onChange={setReviewPhoto}
                    label="Foto Sneaker Anda (Opsional)"
                    helperText="JPG, PNG, atau WEBP maks. 5 MB"
                  />

                  {error && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-destructive"
                    >
                      {error}
                    </p>
                  )}

                  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
                    <button
                      type="button"
                      onClick={() => setActiveProductId(null)}
                      className="min-h-[44px] w-full rounded-[4px] border border-border bg-background px-4 text-xs font-medium text-muted-foreground hover:text-foreground sm:h-9 sm:min-h-0 sm:w-auto"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={isPending}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[4px] bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60 sm:h-9 sm:min-h-0 sm:w-auto"
                    >
                      {isPending && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      <span>Kirim Ulasan</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

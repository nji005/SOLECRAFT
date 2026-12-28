"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  Loader2,
  ShoppingBag,
} from "lucide-react";
import {
  selectCartSubtotal,
  useCartStore,
} from "@/frontend/stores/cart.store";
import {
  calculateShippingCost,
  getPaymentMethodById,
  isInstantCourierEligible,
  SHIPPING_METHODS,
  type PaymentMethodId,
  type ShippingMethodId,
} from "@/shared/schemas/checkout.schema";
import {
  createAddressAction,
  updateAddressAction,
  type SavedAddressItem,
} from "@/app/actions/address.actions";
import {
  createCheckoutOrderAction,
  previewVoucherAction,
  quoteCheckoutShippingAction,
} from "@/app/actions/checkout.actions";
import type { ShippingQuoteResult } from "@/shared/types/shipping";
import { formatIDR } from "@/shared/utils/format-currency";
import { cn } from "@/frontend/lib/utils";
import { SneakerImage } from "./SneakerImage";
import {
  CheckoutAddressSection,
  type AddressFormState,
} from "./checkout/CheckoutAddressSection";
import { CheckoutShippingSection } from "./checkout/CheckoutShippingSection";
import { CheckoutPaymentSection } from "./checkout/CheckoutPaymentSection";
import { CheckoutOrderSummary } from "./checkout/CheckoutOrderSummary";

interface CheckoutClientProps {
  initialAddresses: SavedAddressItem[];
  userName: string;
}

const EMPTY_ADDRESS_FORM: AddressFormState = {
  id: "",
  label: "Rumah",
  recipientName: "",
  phone: "",
  streetAddress: "",
  city: "",
  province: "",
  postalCode: "",
  isDefault: false,
};

export function CheckoutClient({
  initialAddresses,
  userName,
}: CheckoutClientProps) {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clearCart);
  const closeCart = useCartStore((s) => s.closeCart);
  const subtotal = useCartStore(selectCartSubtotal);

  const [hydrated, setHydrated] = React.useState(false);
  const [redirectingOrderCode, setRedirectingOrderCode] = React.useState<
    string | null
  >(null);
  const [mobileSummaryOpen, setMobileSummaryOpen] = React.useState(false);

  React.useEffect(() => {
    closeCart();
    if (useCartStore.persist.hasHydrated()) {
      setHydrated(true);
      return;
    }
    const unsub = useCartStore.persist.onFinishHydration(() => {
      setHydrated(true);
    });
    useCartStore.persist.rehydrate();
    return unsub;
  }, [closeCart]);

  const [addresses, setAddresses] =
    React.useState<SavedAddressItem[]>(initialAddresses);
  const [selectedAddressId, setSelectedAddressId] = React.useState<string>(
    initialAddresses.find((a) => a.isDefault)?.id ??
      initialAddresses[0]?.id ??
      ""
  );
  const [showAddressForm, setShowAddressForm] = React.useState(
    initialAddresses.length === 0
  );
  const [addressForm, setAddressForm] = React.useState<AddressFormState>({
    ...EMPTY_ADDRESS_FORM,
    recipientName: userName,
  });
  const [addressError, setAddressError] = React.useState<string | null>(null);
  const [savingAddress, setSavingAddress] = React.useState(false);

  const [deliveryNotes, setDeliveryNotes] = React.useState("");
  const [shippingMethodId, setShippingMethodId] =
    React.useState<ShippingMethodId>("jne-yes");
  const [paymentMethod, setPaymentMethod] =
    React.useState<PaymentMethodId>("bca_va");
  const [shippingQuote, setShippingQuote] =
    React.useState<ShippingQuoteResult | null>(null);
  const [loadingShippingQuote, setLoadingShippingQuote] = React.useState(false);

  // Voucher state
  const [voucherInput, setVoucherInput] = React.useState("");
  const [appliedVoucher, setAppliedVoucher] = React.useState<{
    code: string;
    discountAmount: number;
  } | null>(null);
  const [voucherError, setVoucherError] = React.useState<string | null>(null);
  const [applyingVoucher, setApplyingVoucher] = React.useState(false);

  // Order submission state
  const [submittingOrder, setSubmittingOrder] = React.useState(false);
  const [checkoutError, setCheckoutError] = React.useState<string | null>(null);

  const hasPreOrderItems = items.some(
    (item) => item.availabilityType === "PRE_ORDER"
  );

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId);
  const instantAddressEligible = selectedAddress
    ? isInstantCourierEligible(selectedAddress.city, selectedAddress.province)
    : false;

  // Automatically fallback from Instant Courier if cart has Pre-Order item or address is outside Jabodetabek
  React.useEffect(() => {
    if (
      (hasPreOrderItems || !instantAddressEligible) &&
      shippingMethodId === "instant"
    ) {
      setShippingMethodId("jne-yes");
    }
  }, [hasPreOrderItems, instantAddressEligible, shippingMethodId]);

  const totalUnits = items.reduce((sum, i) => sum + i.quantity, 0);

  // Fetch exact server-quoted zoned/Biteship shipping rates when address or cart changes
  React.useEffect(() => {
    if (!selectedAddressId || totalUnits <= 0) {
      setShippingQuote(null);
      return;
    }

    let cancelled = false;
    setLoadingShippingQuote(true);
    quoteCheckoutShippingAction({
      addressId: selectedAddressId,
      totalPairs: totalUnits,
      subtotal,
      hasPreOrderItems,
    })
      .then((res) => {
        if (cancelled) return;
        if (res.ok && res.quote) {
          setShippingQuote(res.quote);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingShippingQuote(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedAddressId, totalUnits, subtotal, hasPreOrderItems]);

  const activeShippingMethod =
    SHIPPING_METHODS.find((m) => m.id === shippingMethodId) ??
    SHIPPING_METHODS[0];
  const quotedActiveMethod = shippingQuote?.methods.find(
    (m) => m.id === shippingMethodId
  );
  const shippingCost =
    quotedActiveMethod?.cost ??
    calculateShippingCost(shippingMethodId, subtotal);
  const discountAmount = appliedVoucher?.discountAmount ?? 0;
  const totalPayment = Math.max(0, subtotal - discountAmount + shippingCost);
  const activePaymentMeta = getPaymentMethodById(paymentMethod);

  function openNewAddressForm() {
    setAddressError(null);
    setAddressForm({
      ...EMPTY_ADDRESS_FORM,
      recipientName: userName,
      isDefault: addresses.length === 0,
    });
    setShowAddressForm(true);
  }

  function openEditAddressForm(addr: SavedAddressItem) {
    setAddressError(null);
    setAddressForm({
      id: addr.id,
      label: addr.label,
      recipientName: addr.recipientName,
      phone: addr.phone,
      streetAddress: addr.streetAddress,
      city: addr.city,
      province: addr.province,
      postalCode: addr.postalCode,
      isDefault: addr.isDefault,
    });
    setShowAddressForm(true);
  }

  async function handleSaveAddress(e: React.FormEvent) {
    e.preventDefault();
    setAddressError(null);
    setSavingAddress(true);

    const isEditing = Boolean(addressForm.id);
    const result = isEditing
      ? await updateAddressAction({
          id: addressForm.id,
          label: addressForm.label,
          recipientName: addressForm.recipientName,
          phone: addressForm.phone,
          streetAddress: addressForm.streetAddress,
          city: addressForm.city,
          province: addressForm.province,
          postalCode: addressForm.postalCode,
          isDefault: addressForm.isDefault,
        })
      : await createAddressAction({
          label: addressForm.label,
          recipientName: addressForm.recipientName,
          phone: addressForm.phone,
          streetAddress: addressForm.streetAddress,
          city: addressForm.city,
          province: addressForm.province,
          postalCode: addressForm.postalCode,
          isDefault: addressForm.isDefault,
        });

    setSavingAddress(false);

    if (!result.ok || !result.address) {
      setAddressError(result.error ?? "Gagal menyimpan alamat.");
      return;
    }

    const saved = result.address;
    setAddresses((prev) => {
      const resetPrev = saved.isDefault
        ? prev.map((a) => ({ ...a, isDefault: false }))
        : prev;
      if (isEditing) {
        return resetPrev.map((a) => (a.id === saved.id ? saved : a));
      }
      return [saved, ...resetPrev];
    });
    setSelectedAddressId(saved.id);
    setShowAddressForm(false);
  }

  async function handleApplyVoucher() {
    setVoucherError(null);
    const trimmed = voucherInput.trim().toUpperCase();
    if (!trimmed) {
      setVoucherError("Silakan masukkan kode voucher terlebih dahulu.");
      return;
    }

    setApplyingVoucher(true);
    const res = await previewVoucherAction({
      code: trimmed,
      items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
    });
    setApplyingVoucher(false);

    if (!res.ok || !res.code || res.discountAmount === undefined) {
      setAppliedVoucher(null);
      setVoucherError(res.error ?? "Kode voucher tidak valid.");
      return;
    }

    setAppliedVoucher({
      code: res.code,
      discountAmount: res.discountAmount,
    });
    setVoucherInput(res.code);
  }

  function handleRemoveVoucher() {
    setAppliedVoucher(null);
    setVoucherInput("");
    setVoucherError(null);
  }

  async function handlePayNow() {
    setCheckoutError(null);

    if (!selectedAddressId) {
      setCheckoutError(
        "Silakan tambahkan dan pilih alamat pengiriman terlebih dahulu."
      );
      return;
    }

    if (items.length === 0) {
      setCheckoutError("Keranjang belanja Anda masih kosong.");
      return;
    }

    setSubmittingOrder(true);
    const res = await createCheckoutOrderAction({
      addressId: selectedAddressId,
      shippingMethodId,
      paymentMethod,
      voucherCode: appliedVoucher?.code ?? null,
      notes: deliveryNotes.trim() || null,
      items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
    });

    if (!res.ok || !res.orderCode) {
      setSubmittingOrder(false);
      setCheckoutError(
        res.error ??
          "Checkout gagal diproses. Silakan periksa kembali pesanan Anda."
      );
      return;
    }

    // Keep redirecting state mounted before clearing cart to avoid empty-bag flash
    setRedirectingOrderCode(res.orderCode);
    setSubmittingOrder(false);
    clearCart();
    router.push(`/payment/${res.orderCode}`);
  }

  if (redirectingOrderCode) {
    return (
      <div className="mx-auto flex min-h-[65vh] w-full max-w-[1520px] items-center justify-center px-4 py-12 lg:px-10 lg:py-16 xl:px-12">
        <div className="w-full max-w-md rounded-[8px] border border-border bg-background p-6 text-center lg:p-8">
          <Loader2
            className="mx-auto h-8 w-8 animate-spin text-primary"
            aria-hidden="true"
          />
          <p className="mt-4 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Pesanan {redirectingOrderCode} Dibuat
          </p>
          <h1 className="mt-1.5 font-display text-xl font-bold text-foreground">
            Mengalihkan ke Halaman Pembayaran...
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Menyiapkan instruksi pembayaran{" "}
            {activePaymentMeta?.name ?? "Midtrans"} untuk Anda.
          </p>
        </div>
      </div>
    );
  }

  if (!hydrated) {
    return (
      <div className="mx-auto w-full max-w-[1520px] px-4 py-6 lg:px-10 lg:py-16 xl:px-12">
        <div className="h-96 animate-pulse rounded-[8px] border border-border bg-surface" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto flex min-h-[60vh] w-full max-w-[1520px] flex-col items-center justify-center px-4 py-16 text-center lg:px-10 lg:py-20 xl:px-12">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground">
          <ShoppingBag className="h-7 w-7 stroke-[1.5]" aria-hidden="true" />
        </div>
        <h1 className="mt-5 font-display text-xl font-semibold text-foreground lg:text-2xl">
          Keranjang Checkout Anda Kosong
        </h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground lg:text-[15px]">
          Pilih ukuran sneaker favorit Anda terlebih dahulu untuk mengunci stok
          dan melanjutkan ke pembayaran aman Midtrans.
        </p>
        <Link
          href="/products"
          className="mt-7 inline-flex min-h-[44px] items-center gap-2 rounded-[4px] bg-primary px-6 text-[12px] font-semibold tracking-[0.12em] text-primary-foreground uppercase transition-colors hover:bg-primary-hover"
        >
          <span>Jelajahi Sneaker</span>
          <ArrowRight className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div className="pb-24 lg:pb-0">
      {/* Mobile 3-Step Checkout Progress Bar (< lg) */}
      <nav
        aria-label="Tahap checkout"
        className="flex items-center justify-between gap-2 border-b border-border bg-background px-4 py-2.5 lg:hidden"
      >
        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full bg-primary"
            aria-hidden="true"
          />
          <span className="text-[11px] font-bold text-foreground">
            1. Checkout
          </span>
        </div>
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className="h-1.5 w-1.5 rounded-full bg-border"
            aria-hidden="true"
          />
          <span className="text-[11px] font-medium text-muted-foreground">
            2. Pembayaran
          </span>
        </div>
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className="h-1.5 w-1.5 rounded-full bg-border"
            aria-hidden="true"
          />
          <span className="text-[11px] font-medium text-muted-foreground">
            3. Selesai
          </span>
        </div>
      </nav>

      {/* Mobile Collapsible Order Summary Accordion (< lg) */}
      <section
        aria-label="Ringkasan Pesanan"
        className="border-b border-border bg-surface/70 lg:hidden"
      >
        <button
          type="button"
          aria-expanded={mobileSummaryOpen}
          onClick={() => setMobileSummaryOpen((prev) => !prev)}
          className="flex min-h-[48px] w-full items-center justify-between gap-2 px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="inline-flex min-w-0 items-center gap-2 text-xs font-semibold text-foreground">
            <ShoppingBag
              className="h-4 w-4 shrink-0 stroke-[1.5] text-primary"
              aria-hidden="true"
            />
            <span className="truncate">
              Ringkasan Pesanan ({totalUnits} pasang)
            </span>
            <ChevronDown
              className={cn(
                "h-4 w-4 shrink-0 stroke-[1.5] text-muted-foreground transition-transform duration-150",
                mobileSummaryOpen && "rotate-180"
              )}
              aria-hidden="true"
            />
          </span>
          <span className="shrink-0 text-sm font-bold text-foreground tabular-nums">
            {formatIDR(totalPayment)}
          </span>
        </button>

        {mobileSummaryOpen && (
          <div className="space-y-2 border-t border-border/60 px-4 pt-2.5 pb-3.5">
            {items.map((item) => (
              <div
                key={item.variantId}
                className="flex items-center gap-3 rounded-[6px] border border-border bg-background p-2.5"
              >
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[4px] border border-border bg-surface">
                  <SneakerImage
                    src={item.imageUrl}
                    alt={item.productName}
                    brandName={item.brandName}
                    sku={item.sku}
                    colorway={item.colorway}
                    sizes="48px"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {item.productName}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                    EU {item.sizeEu} ·{" "}
                    {item.availabilityType === "READY_STOCK"
                      ? "Ready Stock"
                      : "Pre-Order"}{" "}
                    · Qty {item.quantity}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-bold text-foreground tabular-nums">
                  {formatIDR(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="mx-auto w-full max-w-[1520px] px-4 py-4 lg:px-10 lg:py-8 xl:px-12">
        {/* Desktop Step Progress Indicator (lg: preserved) */}
        <nav
          aria-label="Tahapan checkout"
          className="mb-8 hidden border-b border-border pb-8 lg:block"
        >
          <ol className="flex items-center justify-center gap-4 text-sm">
            <li className="flex items-center gap-4 text-muted-foreground">
              <span>1. Keranjang</span>
              <ArrowRight className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
            </li>
            <li
              className="flex items-center gap-4 font-semibold text-foreground"
              aria-current="step"
            >
              <span>2. Pengiriman &amp; Metode Bayar</span>
              <ArrowRight
                className="h-4 w-4 stroke-[1.5] text-muted-foreground"
                aria-hidden="true"
              />
            </li>
            <li className="text-muted-foreground">
              <span>3. Instruksi Pembayaran</span>
            </li>
          </ol>
        </nav>

        {/* 2-Column 60/40 Split Layout on Desktop, Stacked White Cards on Mobile */}
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-10">
          {/* Left Column (7 cols): Shipping & Payment Form */}
          <div className="flex flex-col gap-4 lg:col-span-7 lg:gap-8">
            <CheckoutAddressSection
              addresses={addresses}
              selectedAddressId={selectedAddressId}
              onSelectAddress={setSelectedAddressId}
              showAddressForm={showAddressForm}
              addressForm={addressForm}
              onAddressFormChange={setAddressForm}
              addressError={addressError}
              savingAddress={savingAddress}
              onOpenNewAddressForm={openNewAddressForm}
              onOpenEditAddressForm={openEditAddressForm}
              onCancelAddressForm={() => setShowAddressForm(false)}
              onSaveAddress={handleSaveAddress}
              deliveryNotes={deliveryNotes}
              onDeliveryNotesChange={setDeliveryNotes}
            />

            <CheckoutShippingSection
              shippingMethodId={shippingMethodId}
              onSelectShippingMethod={setShippingMethodId}
              subtotal={subtotal}
              hasPreOrderItems={hasPreOrderItems}
              instantAddressEligible={instantAddressEligible}
              quotedMethods={shippingQuote?.methods ?? null}
              zoneLabel={shippingQuote?.zoneLabel ?? null}
              loadingRates={loadingShippingQuote}
            />

            <CheckoutPaymentSection
              paymentMethod={paymentMethod}
              onSelectPaymentMethod={setPaymentMethod}
            />
          </div>

          {/* Right Column (5 cols): Sticky Order Summary Panel (Desktop) / Voucher & Cost Breakdown Card (Mobile) */}
          <CheckoutOrderSummary
            items={items}
            totalUnits={totalUnits}
            subtotal={subtotal}
            shippingCost={shippingCost}
            shippingSummaryLabel={activeShippingMethod.summaryLabel}
            paymentMethodLabel={activePaymentMeta?.name ?? "Virtual Account"}
            discountAmount={discountAmount}
            totalPayment={totalPayment}
            voucherInput={voucherInput}
            onVoucherInputChange={setVoucherInput}
            appliedVoucher={appliedVoucher}
            voucherError={voucherError}
            applyingVoucher={applyingVoucher}
            onApplyVoucher={handleApplyVoucher}
            onRemoveVoucher={handleRemoveVoucher}
            checkoutError={checkoutError}
            submittingOrder={submittingOrder}
            hasSelectedAddress={Boolean(selectedAddressId)}
            onPayNow={handlePayNow}
          />
        </div>
      </div>

      {/* Sticky Bottom Pay Bar (< lg) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background px-4 py-3 lg:hidden">
        {checkoutError && (
          <div
            role="alert"
            className="mb-2.5 flex items-start gap-2 rounded-[4px] border border-badge-deal-border bg-badge-deal-bg px-3 py-2 text-xs text-destructive"
          >
            <AlertCircle
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
              aria-hidden="true"
            />
            <span>{checkoutError}</span>
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] leading-tight text-muted-foreground">
              Total Tagihan
            </p>
            <p className="mt-0.5 truncate font-display text-base font-bold leading-tight text-foreground tabular-nums">
              {formatIDR(totalPayment)}
            </p>
          </div>

          <button
            type="button"
            disabled={submittingOrder || !selectedAddressId}
            onClick={handlePayNow}
            className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-1.5 rounded-[4px] bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submittingOrder ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Memproses...</span>
              </>
            ) : (
              <>
                <span>Bayar Sekarang</span>
                <ArrowRight className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

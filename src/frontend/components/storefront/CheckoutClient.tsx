"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, ShoppingBag } from "lucide-react";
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
      setCheckoutError("Silakan tambahkan dan pilih alamat pengiriman terlebih dahulu.");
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
        res.error ?? "Checkout gagal diproses. Silakan periksa kembali pesanan Anda."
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
      <div className="mx-auto flex min-h-[65vh] w-full max-w-[1520px] items-center justify-center px-6 py-16 lg:px-10 xl:px-12">
        <div className="w-full max-w-md rounded-[8px] border border-border bg-background p-8 text-center">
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
            Menyiapkan instruksi pembayaran {activePaymentMeta?.name ?? "Midtrans"}{" "}
            untuk Anda.
          </p>
        </div>
      </div>
    );
  }

  if (!hydrated) {
    return (
      <div className="mx-auto w-full max-w-[1520px] px-6 py-16 lg:px-10 xl:px-12">
        <div className="h-96 animate-pulse rounded-[8px] border border-border bg-background-alt" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto flex min-h-[60vh] w-full max-w-[1520px] flex-col items-center justify-center px-6 py-20 text-center lg:px-10 xl:px-12">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground">
          <ShoppingBag className="h-7 w-7 stroke-[1.5]" aria-hidden="true" />
        </div>
        <h1 className="mt-5 font-display text-2xl font-semibold text-foreground">
          Keranjang Checkout Anda Kosong
        </h1>
        <p className="mt-2 max-w-md text-[15px] text-muted-foreground">
          Pilih ukuran sneaker favorit Anda terlebih dahulu untuk mengunci stok
          dan melanjutkan ke pembayaran aman Midtrans.
        </p>
        <Link
          href="/products"
          className="mt-7 inline-flex h-11 items-center gap-2 rounded-[4px] bg-primary px-6 text-[12px] font-semibold tracking-[0.12em] text-primary-foreground uppercase transition-colors hover:bg-primary-hover"
        >
          <span>Jelajahi Sneaker</span>
          <ArrowRight className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1520px] px-6 py-8 lg:px-10 xl:px-12">
      {/* Step Progress Indicator */}
      <nav
        aria-label="Tahapan checkout"
        className="mb-8 border-b border-border pb-8"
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

      {/* 2-Column 60/40 Split Layout */}
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        {/* Left Column (7 cols): Shipping & Payment Form */}
        <div className="flex flex-col gap-8 lg:col-span-7">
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

        {/* Right Column (5 cols): Sticky Order Summary Panel */}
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
  );
}

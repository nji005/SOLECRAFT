"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import type { SavedAddressItem } from "@/app/actions/address.actions";
import { cn } from "@/frontend/lib/utils";

export interface AddressFormState {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  streetAddress: string;
  city: string;
  province: string;
  postalCode: string;
  isDefault: boolean;
}

interface CheckoutAddressSectionProps {
  addresses: SavedAddressItem[];
  selectedAddressId: string;
  onSelectAddress: (id: string) => void;
  showAddressForm: boolean;
  addressForm: AddressFormState;
  onAddressFormChange: React.Dispatch<React.SetStateAction<AddressFormState>>;
  addressError: string | null;
  savingAddress: boolean;
  onOpenNewAddressForm: () => void;
  onOpenEditAddressForm: (addr: SavedAddressItem) => void;
  onCancelAddressForm: () => void;
  onSaveAddress: (e: React.FormEvent) => void;
  deliveryNotes: string;
  onDeliveryNotesChange: (value: string) => void;
}

export function CheckoutAddressSection({
  addresses,
  selectedAddressId,
  onSelectAddress,
  showAddressForm,
  addressForm,
  onAddressFormChange,
  addressError,
  savingAddress,
  onOpenNewAddressForm,
  onOpenEditAddressForm,
  onCancelAddressForm,
  onSaveAddress,
  deliveryNotes,
  onDeliveryNotesChange,
}: CheckoutAddressSectionProps) {
  return (
    <section
      aria-labelledby="section-address-heading"
      className="border-b border-border pb-8"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1
          id="section-address-heading"
          className="font-display text-lg font-semibold text-foreground"
        >
          01. Kontak &amp; Alamat Pengiriman
        </h1>
        <button
          type="button"
          onClick={onOpenNewAddressForm}
          className="inline-flex items-center gap-1.5 rounded-[4px] border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors duration-150 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Plus className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
          <span>Tambah Alamat Baru</span>
        </button>
      </div>

      {addresses.length > 0 && (
        <fieldset>
          <legend className="sr-only">Select a saved shipping address</legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {addresses.map((addr) => {
              const isSelected = addr.id === selectedAddressId;
              return (
                <label
                  key={addr.id}
                  className={cn(
                    "relative flex cursor-pointer flex-col justify-between rounded-[4px] border p-4 transition-colors duration-150 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
                    isSelected
                      ? "border-primary bg-background-alt"
                      : "border-border bg-background hover:border-primary"
                  )}
                >
                  <input
                    type="radio"
                    name="shipping_address"
                    value={addr.id}
                    checked={isSelected}
                    onChange={() => onSelectAddress(addr.id)}
                    className="sr-only"
                  />
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border bg-background",
                            isSelected ? "border-primary" : "border-border"
                          )}
                        >
                          {isSelected && (
                            <span className="h-2 w-2 rounded-full bg-primary" />
                          )}
                        </span>
                        <span className="text-sm font-semibold text-foreground">
                          {addr.recipientName} — {addr.label}
                        </span>
                      </div>
                      {addr.isDefault && (
                        <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium leading-none text-foreground">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {addr.streetAddress}, {addr.city}, {addr.province}{" "}
                      {addr.postalCode}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                      {addr.phone}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-end border-t border-border pt-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenEditAddressForm(addr);
                      }}
                      className="rounded-[4px] text-xs font-medium text-primary underline underline-offset-4 hover:text-primary-hover"
                    >
                      Edit
                    </button>
                  </div>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {/* Collapsible Add / Edit Address Inline Panel */}
      {showAddressForm && (
        <form
          onSubmit={onSaveAddress}
          className="mt-4 rounded-[4px] border border-border bg-background-alt p-5"
        >
          <p className="mb-4 text-sm font-semibold text-foreground">
            {addressForm.id ? "Ubah Alamat" : "Alamat Pengiriman Baru"}
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="addr-label"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                Address Label
              </label>
              <input
                id="addr-label"
                type="text"
                required
                placeholder="e.g., Home, Office"
                value={addressForm.label}
                onChange={(e) =>
                  onAddressFormChange((p) => ({ ...p, label: e.target.value }))
                }
                className="h-10 w-full rounded-[4px] border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label
                htmlFor="addr-recipient"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                Recipient Name
              </label>
              <input
                id="addr-recipient"
                type="text"
                required
                placeholder="Full name"
                value={addressForm.recipientName}
                onChange={(e) =>
                  onAddressFormChange((p) => ({
                    ...p,
                    recipientName: e.target.value,
                  }))
                }
                className="h-10 w-full rounded-[4px] border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label
                htmlFor="addr-phone"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                Phone Number
              </label>
              <input
                id="addr-phone"
                type="tel"
                required
                placeholder="+62 812-xxxx-xxxx"
                value={addressForm.phone}
                onChange={(e) =>
                  onAddressFormChange((p) => ({ ...p, phone: e.target.value }))
                }
                className="h-10 w-full rounded-[4px] border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label
                htmlFor="addr-postal"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                Postal Code
              </label>
              <input
                id="addr-postal"
                type="text"
                required
                placeholder="12190"
                value={addressForm.postalCode}
                onChange={(e) =>
                  onAddressFormChange((p) => ({
                    ...p,
                    postalCode: e.target.value,
                  }))
                }
                className="h-10 w-full rounded-[4px] border border-border bg-background px-3 text-sm text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label
                htmlFor="addr-city"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                City
              </label>
              <input
                id="addr-city"
                type="text"
                required
                placeholder="Jakarta Selatan"
                value={addressForm.city}
                onChange={(e) =>
                  onAddressFormChange((p) => ({ ...p, city: e.target.value }))
                }
                className="h-10 w-full rounded-[4px] border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label
                htmlFor="addr-province"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                Province
              </label>
              <input
                id="addr-province"
                type="text"
                required
                placeholder="DKI Jakarta"
                value={addressForm.province}
                onChange={(e) =>
                  onAddressFormChange((p) => ({
                    ...p,
                    province: e.target.value,
                  }))
                }
                className="h-10 w-full rounded-[4px] border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="addr-street"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                Full Street Address
              </label>
              <input
                id="addr-street"
                type="text"
                required
                placeholder="Street name, house/building number, district"
                value={addressForm.streetAddress}
                onChange={(e) =>
                  onAddressFormChange((p) => ({
                    ...p,
                    streetAddress: e.target.value,
                  }))
                }
                className="h-10 w-full rounded-[4px] border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={addressForm.isDefault}
              onChange={(e) =>
                onAddressFormChange((p) => ({
                  ...p,
                  isDefault: e.target.checked,
                }))
              }
              className="h-4 w-4 rounded-[3px] border-border accent-primary"
            />
            <span>Jadikan alamat pengiriman utama</span>
          </label>

          {addressError && (
            <p
              role="alert"
              className="mt-2 text-xs font-medium text-destructive"
            >
              {addressError}
            </p>
          )}

          <div className="mt-4 flex items-center justify-end gap-2">
            {addresses.length > 0 && (
              <button
                type="button"
                onClick={onCancelAddressForm}
                className="rounded-[4px] border border-border bg-background px-4 py-2 text-sm text-muted-foreground hover:text-foreground"
              >
                Batal
              </button>
            )}
            <button
              type="submit"
              disabled={savingAddress}
              className="rounded-[4px] bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
            >
              {savingAddress ? "Menyimpan..." : "Simpan Alamat"}
            </button>
          </div>
        </form>
      )}

      {/* Delivery Notes */}
      <div className="mt-6">
        <label
          htmlFor="delivery-notes"
          className="mb-2 block text-sm font-medium text-foreground"
        >
          Catatan Pengiriman
        </label>
        <input
          id="delivery-notes"
          type="text"
          value={deliveryNotes}
          onChange={(e) => onDeliveryNotesChange(e.target.value)}
          placeholder="Catatan opsional untuk kurir, misal titip di satpam atau proteksi double-box"
          className="h-11 w-full rounded-[4px] border border-border bg-background px-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
        />
      </div>
    </section>
  );
}

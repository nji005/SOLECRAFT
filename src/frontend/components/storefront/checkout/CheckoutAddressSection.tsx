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
      className="rounded-[8px] border border-border bg-background p-4 lg:rounded-none lg:border-0 lg:border-b lg:bg-transparent lg:p-0 lg:pb-8"
    >
      <div className="mb-3 flex items-center justify-between gap-2 lg:mb-6 lg:flex-wrap lg:gap-3">
        <h1
          id="section-address-heading"
          className="font-display text-[15px] font-semibold text-foreground lg:text-lg"
        >
          01. Kontak &amp; Alamat Pengiriman
        </h1>
        <button
          type="button"
          onClick={onOpenNewAddressForm}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-[4px] px-1 text-xs font-semibold text-primary transition-colors duration-150 hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:min-h-0 lg:gap-1.5 lg:border lg:border-border lg:bg-background lg:px-4 lg:py-2 lg:text-sm lg:font-medium lg:text-foreground lg:hover:border-primary lg:hover:text-foreground"
        >
          <Plus className="h-3.5 w-3.5 stroke-[1.75] lg:h-4 lg:w-4 lg:stroke-[1.5]" aria-hidden="true" />
          <span className="lg:hidden">Alamat Baru</span>
          <span className="hidden lg:inline">Tambah Alamat Baru</span>
        </button>
      </div>

      {addresses.length > 0 && (
        <fieldset>
          <legend className="sr-only">Pilih alamat pengiriman tersimpan</legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:gap-4">
            {addresses.map((addr) => {
              const isSelected = addr.id === selectedAddressId;
              return (
                <label
                  key={addr.id}
                  className={cn(
                    "relative flex cursor-pointer flex-col justify-between rounded-[6px] border p-3 transition-colors duration-150 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 lg:rounded-[4px] lg:p-4",
                    isSelected
                      ? "border-primary bg-background-alt/60 ring-1 ring-primary lg:bg-background-alt lg:ring-0"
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
                    <div className="mb-1.5 flex items-center justify-between gap-2 lg:mb-2">
                      <div className="flex min-w-0 items-center gap-2">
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
                        <span className="truncate text-xs font-bold text-foreground lg:text-sm lg:font-semibold">
                          {addr.recipientName} — {addr.label}
                        </span>
                      </div>
                      {addr.isDefault && (
                        <span className="shrink-0 rounded-full border border-badge-ready-border bg-badge-ready-bg px-2 py-0.5 text-[10px] font-semibold leading-none text-badge-ready-fg lg:border-0 lg:bg-secondary lg:text-[11px] lg:font-medium lg:text-foreground">
                          Utama
                        </span>
                      )}
                    </div>
                    <p className="pl-6 text-xs leading-relaxed text-muted-foreground lg:pl-0 lg:text-sm">
                      {addr.streetAddress}, {addr.city}, {addr.province}{" "}
                      {addr.postalCode}
                    </p>
                    <p className="mt-1 pl-6 text-xs font-medium text-foreground tabular-nums lg:pl-0 lg:text-sm lg:font-normal lg:text-muted-foreground">
                      {addr.phone}
                    </p>
                  </div>

                  <div className="mt-2.5 flex items-center justify-end border-t border-border pt-1 lg:mt-4 lg:pt-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenEditAddressForm(addr);
                      }}
                      className="inline-flex min-h-[44px] items-center rounded-[4px] px-2 text-xs font-medium text-primary underline underline-offset-4 hover:text-primary-hover lg:min-h-0 lg:px-0"
                    >
                      Ubah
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
          className="mt-3 rounded-[6px] border border-border bg-background-alt p-4 lg:mt-4 lg:rounded-[4px] lg:p-5"
        >
          <p className="mb-3.5 text-sm font-semibold text-foreground lg:mb-4">
            {addressForm.id ? "Ubah Alamat" : "Alamat Pengiriman Baru"}
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:gap-4">
            <div>
              <label
                htmlFor="addr-label"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                Label Alamat
              </label>
              <input
                id="addr-label"
                type="text"
                required
                placeholder="Misal: Rumah, Kantor"
                value={addressForm.label}
                onChange={(e) =>
                  onAddressFormChange((p) => ({ ...p, label: e.target.value }))
                }
                className="h-11 w-full rounded-[4px] border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring lg:h-10"
              />
            </div>
            <div>
              <label
                htmlFor="addr-recipient"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                Nama Penerima
              </label>
              <input
                id="addr-recipient"
                type="text"
                required
                placeholder="Nama lengkap penerima"
                value={addressForm.recipientName}
                onChange={(e) =>
                  onAddressFormChange((p) => ({
                    ...p,
                    recipientName: e.target.value,
                  }))
                }
                className="h-11 w-full rounded-[4px] border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring lg:h-10"
              />
            </div>
            <div>
              <label
                htmlFor="addr-phone"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                Nomor Telepon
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
                className="h-11 w-full rounded-[4px] border border-border bg-background px-3 text-sm text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring lg:h-10"
              />
            </div>
            <div>
              <label
                htmlFor="addr-postal"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                Kode Pos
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
                className="h-11 w-full rounded-[4px] border border-border bg-background px-3 text-sm text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring lg:h-10"
              />
            </div>
            <div>
              <label
                htmlFor="addr-city"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                Kota / Kabupaten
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
                className="h-11 w-full rounded-[4px] border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring lg:h-10"
              />
            </div>
            <div>
              <label
                htmlFor="addr-province"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                Provinsi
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
                className="h-11 w-full rounded-[4px] border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring lg:h-10"
              />
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="addr-street"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                Alamat Lengkap
              </label>
              <input
                id="addr-street"
                type="text"
                required
                placeholder="Nama jalan, nomor rumah/gedung, kecamatan"
                value={addressForm.streetAddress}
                onChange={(e) =>
                  onAddressFormChange((p) => ({
                    ...p,
                    streetAddress: e.target.value,
                  }))
                }
                className="h-11 w-full rounded-[4px] border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring lg:h-10"
              />
            </div>
          </div>

          <label className="mt-3 inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs text-muted-foreground lg:min-h-0">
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
                className="min-h-[44px] rounded-[4px] border border-border bg-background px-4 py-2 text-sm text-muted-foreground hover:text-foreground lg:min-h-0"
              >
                Batal
              </button>
            )}
            <button
              type="submit"
              disabled={savingAddress}
              className="min-h-[44px] rounded-[4px] bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50 lg:min-h-0"
            >
              {savingAddress ? "Menyimpan..." : "Simpan Alamat"}
            </button>
          </div>
        </form>
      )}

      {/* Delivery Notes */}
      <div className="mt-3 lg:mt-6">
        <label
          htmlFor="delivery-notes"
          className="sr-only lg:not-sr-only lg:mb-2 lg:block lg:text-sm lg:font-medium lg:text-foreground"
        >
          Catatan Pengiriman (Opsional)
        </label>
        <input
          id="delivery-notes"
          type="text"
          value={deliveryNotes}
          onChange={(e) => onDeliveryNotesChange(e.target.value)}
          placeholder="Catatan Pengiriman (Opsional, mis. titip satpam)"
          className="h-11 w-full rounded-[4px] border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 lg:px-4 lg:text-sm"
        />
      </div>
    </section>
  );
}

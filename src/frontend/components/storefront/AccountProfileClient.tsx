"use client";

import * as React from "react";
import { Check, Mail, Plus, Trash2 } from "lucide-react";
import {
  createAddressAction,
  deleteAddressAction,
  setDefaultAddressAction,
  updateProfileAction,
  type SavedAddressItem,
} from "@/app/actions/address.actions";
import { cn } from "@/frontend/lib/utils";

interface AccountProfileClientProps {
  initialProfile: {
    name: string;
    email: string;
    phone: string;
    emailVerified?: boolean;
  };
  initialAddresses: SavedAddressItem[];
}

export function AccountProfileClient({
  initialProfile,
  initialAddresses,
}: AccountProfileClientProps) {
  const [name, setName] = React.useState(initialProfile.name);
  const [phone, setPhone] = React.useState(initialProfile.phone);
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [profileSaved, setProfileSaved] = React.useState(false);
  const [profileError, setProfileError] = React.useState<string | null>(null);

  const [addresses, setAddresses] =
    React.useState<SavedAddressItem[]>(initialAddresses);
  const [showAddForm, setShowAddForm] = React.useState(false);
  const [newAddr, setNewAddr] = React.useState({
    label: "Home",
    recipientName: initialProfile.name,
    phone: initialProfile.phone,
    streetAddress: "",
    city: "",
    province: "",
    postalCode: "",
    isDefault: false,
  });
  const [addrError, setAddrError] = React.useState<string | null>(null);
  const [savingAddr, setSavingAddr] = React.useState(false);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileError(null);
    setProfileSaved(false);
    setSavingProfile(true);
    const res = await updateProfileAction({ name, phone });
    setSavingProfile(false);
    if (!res.ok) {
      setProfileError(res.error ?? "Failed to update profile.");
      return;
    }
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2500);
  }

  async function handleCreateAddress(e: React.FormEvent) {
    e.preventDefault();
    setAddrError(null);
    setSavingAddr(true);
    const res = await createAddressAction(newAddr);
    setSavingAddr(false);
    if (!res.ok || !res.address) {
      setAddrError(res.error ?? "Failed to save address.");
      return;
    }

    const saved = res.address;
    setAddresses((prev) => {
      const cleaned = saved.isDefault
        ? prev.map((a) => ({ ...a, isDefault: false }))
        : prev;
      return [saved, ...cleaned];
    });
    setShowAddForm(false);
    setNewAddr({
      label: "Office",
      recipientName: name,
      phone,
      streetAddress: "",
      city: "",
      province: "",
      postalCode: "",
      isDefault: false,
    });
  }

  async function handleSetDefault(id: string) {
    const res = await setDefaultAddressAction(id);
    if (res.ok) {
      setAddresses((prev) =>
        prev.map((a) => ({ ...a, isDefault: a.id === id }))
      );
    }
  }

  async function handleDelete(id: string) {
    const res = await deleteAddressAction(id);
    if (res.ok) {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    }
  }

  return (
    <div className="flex flex-col gap-10">
      {initialProfile.emailVerified === false && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-[8px] border border-badge-po-border bg-badge-po-bg px-5 py-4 text-xs leading-relaxed text-badge-po-fg"
        >
          <Mail className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              Email Anda belum terverifikasi ({initialProfile.email})
            </p>
            <p className="mt-0.5">
              Kami telah mengirimkan tautan verifikasi saat pendaftaran. Silakan
              cek kotak masuk atau folder spam email Anda untuk menyelesaikan
              verifikasi akun.
            </p>
          </div>
        </div>
      )}

      {/* Profile Details Card */}
      <section className="rounded-[8px] border border-border bg-background p-6">
        <h2 className="font-display text-lg font-semibold text-foreground">
          Profile Details
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your account identity and contact details for delivery updates.
        </p>

        <form
          onSubmit={handleSaveProfile}
          className="mt-6 grid max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2"
        >
          <div>
            <label
              htmlFor="profile-name"
              className="mb-1.5 block text-xs font-medium text-foreground"
            >
              Full Name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div>
            <label
              htmlFor="profile-email"
              className="mb-1.5 block text-xs font-medium text-foreground"
            >
              Email Address
            </label>
            <input
              id="profile-email"
              type="email"
              disabled
              value={initialProfile.email}
              className="h-10 w-full cursor-not-allowed rounded-[4px] border border-border bg-background-alt px-3.5 text-sm text-muted-foreground"
            />
          </div>

          <div>
            <label
              htmlFor="profile-phone"
              className="mb-1.5 block text-xs font-medium text-foreground"
            >
              Phone Number
            </label>
            <input
              id="profile-phone"
              type="tel"
              placeholder="+62 812-xxxx-xxxx"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-10 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="flex items-end gap-3">
            <button
              type="submit"
              disabled={savingProfile}
              className="h-10 rounded-[4px] bg-primary px-5 text-xs font-semibold tracking-[0.1em] text-primary-foreground uppercase hover:bg-primary-hover disabled:opacity-50"
            >
              {savingProfile ? "Saving..." : "Save Changes"}
            </button>
            {profileSaved && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-badge-ready-fg">
                <Check className="h-3.5 w-3.5" /> Saved
              </span>
            )}
          </div>

          {profileError && (
            <p className="text-xs font-medium text-destructive sm:col-span-2">
              {profileError}
            </p>
          )}
        </form>
      </section>

      {/* Saved Shipping Addresses */}
      <section>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-foreground">
              Saved Shipping Addresses
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Used for faster one-click selection during Midtrans checkout.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex h-10 items-center gap-1.5 rounded-[4px] border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:border-primary"
          >
            <Plus className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
            <span>Add New Address</span>
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleCreateAddress}
            className="mb-6 rounded-[8px] border border-border bg-background-alt p-6"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">Label</label>
                <input
                  type="text"
                  required
                  value={newAddr.label}
                  onChange={(e) =>
                    setNewAddr((p) => ({ ...p, label: e.target.value }))
                  }
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Recipient Name
                </label>
                <input
                  type="text"
                  required
                  value={newAddr.recipientName}
                  onChange={(e) =>
                    setNewAddr((p) => ({ ...p, recipientName: e.target.value }))
                  }
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Phone</label>
                <input
                  type="tel"
                  required
                  value={newAddr.phone}
                  onChange={(e) =>
                    setNewAddr((p) => ({ ...p, phone: e.target.value }))
                  }
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Postal Code
                </label>
                <input
                  type="text"
                  required
                  value={newAddr.postalCode}
                  onChange={(e) =>
                    setNewAddr((p) => ({ ...p, postalCode: e.target.value }))
                  }
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">City</label>
                <input
                  type="text"
                  required
                  value={newAddr.city}
                  onChange={(e) =>
                    setNewAddr((p) => ({ ...p, city: e.target.value }))
                  }
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Province
                </label>
                <input
                  type="text"
                  required
                  value={newAddr.province}
                  onChange={(e) =>
                    setNewAddr((p) => ({ ...p, province: e.target.value }))
                  }
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium">
                  Street Address
                </label>
                <input
                  type="text"
                  required
                  value={newAddr.streetAddress}
                  onChange={(e) =>
                    setNewAddr((p) => ({ ...p, streetAddress: e.target.value }))
                  }
                  className="h-10 w-full rounded-[4px] border border-border bg-background px-3 text-sm"
                />
              </div>
            </div>

            {addrError && (
              <p className="mt-2 text-xs text-destructive">{addrError}</p>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-[4px] border border-border bg-background px-4 py-2 text-sm text-muted-foreground"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingAddr}
                className="rounded-[4px] bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
              >
                {savingAddr ? "Saving..." : "Save Address"}
              </button>
            </div>
          </form>
        )}

        {addresses.length === 0 ? (
          <div className="rounded-[8px] border border-border bg-background-alt p-8 text-center text-sm text-muted-foreground">
            No saved addresses yet. Add one for faster checkout.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className={cn(
                  "flex flex-col justify-between rounded-[8px] border p-5",
                  addr.isDefault
                    ? "border-primary bg-background-alt"
                    : "border-border bg-background"
                )}
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">
                      {addr.recipientName} — {addr.label}
                    </p>
                    {addr.isDefault && (
                      <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-foreground">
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

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  {!addr.isDefault ? (
                    <button
                      type="button"
                      onClick={() => handleSetDefault(addr.id)}
                      className="text-xs font-medium text-primary underline underline-offset-4 hover:text-primary-hover"
                    >
                      Set as Default
                    </button>
                  ) : (
                    <span className="text-xs text-text-muted">
                      Primary shipping address
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(addr.id)}
                    aria-label={`Delete ${addr.label} address`}
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

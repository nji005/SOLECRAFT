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
    label: "Rumah",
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
      setProfileError(res.error ?? "Gagal memperbarui profil.");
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
      setAddrError(res.error ?? "Gagal menyimpan alamat.");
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
      label: "Kantor",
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
    <div className="flex flex-col gap-5 lg:gap-10">
      {initialProfile.emailVerified === false && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-[8px] border border-badge-po-border bg-badge-po-bg p-4 text-xs leading-relaxed text-badge-po-fg lg:gap-3 lg:px-5 lg:py-4"
        >
          <Mail className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="break-words font-semibold">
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
      <section className="rounded-[8px] border border-border bg-background p-4 lg:p-6">
        <h2 className="font-display text-base font-semibold text-foreground lg:text-lg">
          Detail Profil
        </h2>
        <p className="mt-1 text-xs text-muted-foreground lg:text-sm">
          Kelola identitas akun dan nomor kontak untuk pembaruan status
          pengiriman.
        </p>

        <form
          onSubmit={handleSaveProfile}
          className="mt-4 grid max-w-2xl grid-cols-1 gap-3.5 sm:grid-cols-2 lg:mt-6 lg:gap-4"
        >
          <div>
            <label
              htmlFor="profile-name"
              className="mb-1.5 block text-xs font-medium text-foreground"
            >
              Nama Lengkap
            </label>
            <input
              id="profile-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring lg:h-10"
            />
          </div>

          <div>
            <label
              htmlFor="profile-email"
              className="mb-1.5 block text-xs font-medium text-foreground"
            >
              Alamat Email
            </label>
            <input
              id="profile-email"
              type="email"
              disabled
              value={initialProfile.email}
              className="h-11 w-full cursor-not-allowed rounded-[4px] border border-border bg-background-alt px-3.5 text-sm text-muted-foreground lg:h-10"
            />
          </div>

          <div>
            <label
              htmlFor="profile-phone"
              className="mb-1.5 block text-xs font-medium text-foreground"
            >
              Nomor Telepon
            </label>
            <input
              id="profile-phone"
              type="tel"
              placeholder="+62 812-xxxx-xxxx"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-11 w-full rounded-[4px] border border-border bg-background px-3.5 text-sm text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring lg:h-10"
            />
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <button
              type="submit"
              disabled={savingProfile}
              className="min-h-[44px] w-full rounded-[4px] bg-primary px-5 text-xs font-semibold tracking-[0.1em] text-primary-foreground uppercase hover:bg-primary-hover disabled:opacity-50 sm:h-10 sm:min-h-0 sm:w-auto"
            >
              {savingProfile ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
            {profileSaved && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-badge-ready-fg">
                <Check className="h-3.5 w-3.5" /> Tersimpan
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
      <section className="rounded-[8px] border border-border bg-background p-4 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between lg:mb-5">
          <div>
            <h2 className="font-display text-base font-semibold text-foreground lg:text-lg">
              Alamat Pengiriman Tersimpan
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground lg:text-sm">
              Digunakan untuk pemilihan alamat cepat saat checkout.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[4px] border border-border bg-background px-4 text-xs font-semibold text-foreground transition-colors hover:border-primary sm:h-10 sm:min-h-0 sm:w-auto sm:text-sm sm:font-medium"
          >
            <Plus className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
            <span>Tambah Alamat Baru</span>
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleCreateAddress}
            className="mb-4 rounded-[8px] border border-border bg-background-alt p-4 lg:mb-6 lg:p-6"
          >
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:gap-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Label Alamat
                </label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Rumah, Kantor"
                  value={newAddr.label}
                  onChange={(e) =>
                    setNewAddr((p) => ({ ...p, label: e.target.value }))
                  }
                  className="h-11 w-full rounded-[4px] border border-border bg-background px-3 text-sm lg:h-10"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Nama Penerima
                </label>
                <input
                  type="text"
                  required
                  placeholder="Nama lengkap penerima"
                  value={newAddr.recipientName}
                  onChange={(e) =>
                    setNewAddr((p) => ({ ...p, recipientName: e.target.value }))
                  }
                  className="h-11 w-full rounded-[4px] border border-border bg-background px-3 text-sm lg:h-10"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Nomor Telepon
                </label>
                <input
                  type="tel"
                  required
                  placeholder="+62 812-xxxx-xxxx"
                  value={newAddr.phone}
                  onChange={(e) =>
                    setNewAddr((p) => ({ ...p, phone: e.target.value }))
                  }
                  className="h-11 w-full rounded-[4px] border border-border bg-background px-3 text-sm tabular-nums lg:h-10"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Kode Pos
                </label>
                <input
                  type="text"
                  required
                  placeholder="12190"
                  value={newAddr.postalCode}
                  onChange={(e) =>
                    setNewAddr((p) => ({ ...p, postalCode: e.target.value }))
                  }
                  className="h-11 w-full rounded-[4px] border border-border bg-background px-3 text-sm tabular-nums lg:h-10"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Kota / Kabupaten
                </label>
                <input
                  type="text"
                  required
                  placeholder="Jakarta Selatan"
                  value={newAddr.city}
                  onChange={(e) =>
                    setNewAddr((p) => ({ ...p, city: e.target.value }))
                  }
                  className="h-11 w-full rounded-[4px] border border-border bg-background px-3 text-sm lg:h-10"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Provinsi
                </label>
                <input
                  type="text"
                  required
                  placeholder="DKI Jakarta"
                  value={newAddr.province}
                  onChange={(e) =>
                    setNewAddr((p) => ({ ...p, province: e.target.value }))
                  }
                  className="h-11 w-full rounded-[4px] border border-border bg-background px-3 text-sm lg:h-10"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Alamat Lengkap
                </label>
                <input
                  type="text"
                  required
                  placeholder="Nama jalan, nomor rumah/gedung, kecamatan"
                  value={newAddr.streetAddress}
                  onChange={(e) =>
                    setNewAddr((p) => ({ ...p, streetAddress: e.target.value }))
                  }
                  className="h-11 w-full rounded-[4px] border border-border bg-background px-3 text-sm lg:h-10"
                />
              </div>
            </div>

            {addrError && (
              <p className="mt-2 text-xs text-destructive">{addrError}</p>
            )}

            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="min-h-[44px] w-full rounded-[4px] border border-border bg-background px-4 py-2 text-sm text-muted-foreground sm:min-h-0 sm:w-auto"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingAddr}
                className="min-h-[44px] w-full rounded-[4px] bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50 sm:min-h-0 sm:w-auto"
              >
                {savingAddr ? "Menyimpan..." : "Simpan Alamat"}
              </button>
            </div>
          </form>
        )}

        {addresses.length === 0 ? (
          <div className="rounded-[8px] border border-border bg-background-alt p-6 text-center text-xs text-muted-foreground lg:p-8 lg:text-sm">
            Belum ada alamat tersimpan. Tambahkan alamat untuk mempercepat
            proses checkout.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:gap-4">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className={cn(
                  "flex flex-col justify-between rounded-[8px] border p-4 lg:p-5",
                  addr.isDefault
                    ? "border-primary bg-background-alt"
                    : "border-border bg-background"
                )}
              >
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2 lg:mb-2">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {addr.recipientName} — {addr.label}
                    </p>
                    {addr.isDefault && (
                      <span className="shrink-0 rounded-full border border-badge-ready-border bg-badge-ready-bg px-2.5 py-0.5 text-[10px] font-semibold text-badge-ready-fg lg:border-0 lg:bg-secondary lg:text-[11px] lg:font-medium lg:text-foreground">
                        Utama
                      </span>
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground lg:text-sm">
                    {addr.streetAddress}, {addr.city}, {addr.province}{" "}
                    {addr.postalCode}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground tabular-nums lg:text-sm">
                    {addr.phone}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-border pt-2 lg:mt-4 lg:pt-3">
                  {!addr.isDefault ? (
                    <button
                      type="button"
                      onClick={() => handleSetDefault(addr.id)}
                      className="inline-flex min-h-[44px] items-center text-xs font-medium text-primary underline underline-offset-4 hover:text-primary-hover lg:min-h-0"
                    >
                      Jadikan Utama
                    </button>
                  ) : (
                    <span className="text-xs text-text-muted">
                      Alamat pengiriman utama
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(addr.id)}
                    aria-label={`Hapus alamat ${addr.label}`}
                    className="inline-flex min-h-[44px] items-center gap-1 px-2 text-xs text-muted-foreground hover:text-destructive lg:min-h-0 lg:px-0"
                  >
                    <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
                    <span>Hapus</span>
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

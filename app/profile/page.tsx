"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { Camera, Check, Loader2 } from "lucide-react";
import { useAuth, type AppUser } from "@/lib/auth/context";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { useImageUpload } from "@/lib/hooks/useImageUpload";

const ROLE_LABEL: Record<string, string> = {
  buyer: "Buyer",
  seller: "Seller",
  hub_operator: "Admin",
};

export default function ProfilePage() {
  const { profile, firebaseUser, loading: authLoading, updateProfile } = useAuth();

  if (authLoading) {
    return <div className="px-6 py-24 text-center text-slate">Loading…</div>;
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center">
        <h1 className="font-display text-[20px] text-navy">Sign in required</h1>
        <Link href="/sign-in" className="mt-6 inline-block">
          <Button size="lg">Sign in</Button>
        </Link>
      </div>
    );
  }

  return (
    <ProfileForm
      key={profile._id}
      profile={profile}
      googlePhotoUrl={firebaseUser?.photoURL ?? null}
      getToken={() => firebaseUser!.getIdToken()}
      updateProfile={updateProfile}
    />
  );
}

interface ProfileFormProps {
  profile: AppUser;
  googlePhotoUrl: string | null;
  getToken: () => Promise<string>;
  updateProfile: (patch: Partial<Pick<AppUser, "name" | "phone" | "address" | "avatarUrl">>) => Promise<void>;
}

function ProfileForm({ profile, googlePhotoUrl, getToken, updateProfile }: ProfileFormProps) {
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [address, setAddress] = useState(profile.address);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { upload, uploading, error: uploadError } = useImageUpload(getToken);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const initial = name.charAt(0).toUpperCase() || "?";
  const previewPhoto = avatarUrl || googlePhotoUrl || "";

  async function handleAvatarChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const url = await upload(file, "avatars").catch(() => null);
    if (url) {
      setAvatarUrl(url);
      setAvatarFailed(false);
      setSaved(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Name can't be empty");
      return;
    }
    setSubmitting(true);
    setError(null);
    setSaved(false);
    try {
      await updateProfile({ name: name.trim(), phone, address, avatarUrl });
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save changes");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <p className="eyebrow text-teal">Account</p>
      <h1 className="mt-1.5 font-display text-[22px] leading-tight text-navy">Your profile</h1>
      <p className="mt-1 text-[13px] text-slate">
        Manage your name, avatar, and contact details.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 rounded-lg border border-line bg-white p-6 sm:p-7">
        <div className="flex items-center gap-5">
          <div className="relative shrink-0">
            {previewPhoto && !avatarFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewPhoto}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="h-20 w-20 rounded-full object-cover ring-1 ring-black/5"
              />
            ) : (
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-linear-to-br from-teal to-teal-dark text-[26px] font-semibold text-white ring-1 ring-black/5">
                {initial}
              </span>
            )}
            {uploading && (
              <div className="absolute inset-0 flex items-center justify-center rounded-full bg-navy/40">
                <Loader2 size={20} className="animate-spin text-white" />
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarChange}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              aria-label="Change avatar"
              className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border border-line bg-white text-navy shadow-sm transition-colors hover:border-teal hover:text-teal disabled:opacity-60"
            >
              <Camera size={13} />
            </button>
          </div>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold text-navy">{profile.name}</p>
            <p className="truncate text-[13px] text-slate">{profile.email}</p>
            <span className="mt-1.5 inline-block rounded-[4px] bg-surface px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-teal">
              {ROLE_LABEL[profile.role]}
            </span>
            {uploadError && <p className="mt-1.5 text-[12px] text-[#9A3324]">{uploadError}</p>}
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSaved(false);
              }}
              required
            />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" value={profile.email} disabled className="cursor-not-allowed bg-surface text-slate" />
          </div>
          <div>
            <Label htmlFor="phone">Phone number</Label>
            <Input
              id="phone"
              type="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setSaved(false);
              }}
              placeholder="+91 98765 43210"
            />
          </div>
          <div>
            <Label htmlFor="role">Role</Label>
            <Input id="role" value={ROLE_LABEL[profile.role]} disabled className="cursor-not-allowed bg-surface text-slate" />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="address">Address</Label>
            <textarea
              id="address"
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                setSaved(false);
              }}
              rows={3}
              placeholder="Street, city, state, PIN code"
              className="w-full rounded-md border border-line bg-white px-3 py-2 text-[13.5px] text-navy placeholder:text-slate/70 outline-none transition-colors focus:border-teal focus:ring-2 focus:ring-teal/15"
            />
          </div>
        </div>

        {error && (
          <p className="mt-4 rounded-md bg-[#FBEAE7] p-2.5 text-[12.5px] text-[#9A3324]">{error}</p>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          {saved && !submitting && (
            <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-teal">
              <Check size={14} /> Saved
            </span>
          )}
          <Button type="submit" disabled={submitting || uploading}>
            {submitting ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}

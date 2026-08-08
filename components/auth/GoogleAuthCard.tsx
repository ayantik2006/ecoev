"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BatteryCharging } from "lucide-react";
import { useAuth, type Role } from "@/lib/auth/context";
import { Button } from "@/components/ui/button";

const baseRoleOptions: { value: Role; label: string; hint: string }[] = [
  { value: "buyer", label: "Buyer", hint: "Browse and purchase certified packs" },
  { value: "seller", label: "Seller", hint: "Get a buy-back quote for your EV battery" },
];

const adminRoleOption: { value: Role; label: string; hint: string } = {
  value: "hub_operator",
  label: "Admin",
  hint: "Run the hub — one-time claim, unavailable once taken",
};

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden>
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.9c1.7-1.57 2.7-3.87 2.7-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.9-2.26c-.8.54-1.84.86-3.06.86-2.35 0-4.34-1.59-5.05-3.72H.94v2.33A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.95 10.7A5.4 5.4 0 0 1 3.67 9c0-.59.1-1.16.28-1.7V4.97H.94A9 9 0 0 0 0 9c0 1.45.35 2.83.94 4.03z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.51.45 3.44 1.35l2.58-2.58C13.46.9 11.43 0 9 0A9 9 0 0 0 .94 4.97l3.01 2.33C4.66 5.17 6.65 3.58 9 3.58z" />
    </svg>
  );
}

export function GoogleAuthCard({
  heading,
  subheading,
}: {
  heading: string;
  subheading: string;
}) {
  const { signInWithGoogle, needsRoleSelection, completeSignup, profile } = useAuth();
  const router = useRouter();
  const [role, setRole] = useState<Role>("buyer");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adminAvailable, setAdminAvailable] = useState(false);

  useEffect(() => {
    if (!needsRoleSelection) return;
    fetch("/api/users/admin-exists")
      .then((res) => res.json())
      .then((data) => setAdminAvailable(!data.exists))
      .catch(() => setAdminAvailable(false));
  }, [needsRoleSelection]);

  const roleOptions = adminAvailable ? [...baseRoleOptions, adminRoleOption] : baseRoleOptions;

  function destinationFor(r: Role) {
    return r === "hub_operator" ? "/dashboard" : "/marketplace";
  }

  async function handleGoogle() {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleCompleteSignup() {
    setError(null);
    setLoading(true);
    try {
      await completeSignup(role);
      router.push(destinationFor(role));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not finish setting up your account");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (profile) router.replace(destinationFor(profile.role));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  return (
    <div className="mx-auto flex min-h-[calc(100vh-56px)] max-w-sm flex-col justify-center px-6 py-16">
      <BatteryCharging size={22} className="text-teal" strokeWidth={2.25} />
      <h1 className="mt-3 font-display text-[24px] leading-tight text-navy">{heading}</h1>
      <p className="mt-1.5 text-[13.5px] text-slate">{subheading}</p>

      {!needsRoleSelection && (
        <Button
          size="lg"
          variant="outline"
          className="mt-7 w-full justify-center gap-2.5 border-line bg-white"
          disabled={loading}
          onClick={handleGoogle}
        >
          <GoogleIcon />
          {loading ? "Connecting…" : "Get started with Google"}
        </Button>
      )}

      {needsRoleSelection && (
        <div className="mt-7">
          <p className="text-[12.5px] font-semibold uppercase tracking-wide text-slate">
            One more step — choose your role
          </p>
          <div className="mt-3 space-y-2">
            {roleOptions.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => setRole(r.value)}
                className={`w-full rounded-md border px-3 py-2.5 text-left transition-colors ${
                  role === r.value
                    ? "border-teal bg-surface"
                    : "border-line bg-white hover:border-teal/50"
                }`}
              >
                <p className="text-[13.5px] font-semibold text-navy">{r.label}</p>
                <p className="text-[12px] text-slate">{r.hint}</p>
              </button>
            ))}
          </div>

          <Button size="lg" className="mt-4 w-full" disabled={loading} onClick={handleCompleteSignup}>
            {loading ? "Setting up…" : "Continue"}
          </Button>
        </div>
      )}

      {error && (
        <p className="mt-4 rounded-md bg-[#FBEAE7] p-2.5 text-[12.5px] text-[#9A3324]">{error}</p>
      )}
    </div>
  );
}

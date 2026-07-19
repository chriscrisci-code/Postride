"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageShell } from "@/components/ui";
import { useSession } from "@/lib/session-store";

export default function DriverPayoutPage() {
  const { user, linkDriverPayout } = useSession();
  const router = useRouter();
  const [last4, setLast4] = useState("6789");
  const [routing, setRouting] = useState("110000000");
  const [account, setAccount] = useState("000123456789");

  if (!user) {
    return (
      <PageShell title="Payout">
        <Link href="/auth/login">Sign in</Link>
      </PageShell>
    );
  }

  if (user.driver.status !== "APPROVED_PENDING_PAYOUT") {
    return (
      <PageShell
        title="Payout not available yet"
        subtitle="Bank details are collected only after background check and platform approval."
      >
        <p className="mb-4 text-sm text-[var(--muted)]">
          Current status does not allow Stripe Connect yet.
        </p>
        <Link href="/driver/onboarding" className="text-[var(--accent)]">
          Back to onboarding
        </Link>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Link payout account"
      subtitle="Stripe Connect (demo). This bank receives trip payouts. Your rider card is separate and stays for paying as a rider."
    >
      <form
        className="grid max-w-md gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          linkDriverPayout({ bankLast4: last4.slice(-4) });
          router.push("/driver/offers");
        }}
      >
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Routing number</span>
          <input
            value={routing}
            onChange={(e) => setRouting(e.target.value)}
            className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Account number</span>
          <input
            value={account}
            onChange={(e) => setAccount(e.target.value)}
            className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Account last 4 (confirm)</span>
          <input
            value={last4}
            maxLength={4}
            onChange={(e) => setLast4(e.target.value.replace(/\D/g, ""))}
            className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
          />
        </label>
        <p className="text-xs text-[var(--muted)]">
          In production this is Stripe-hosted Connect onboarding (KYC + bank).
          No raw bank numbers touch our servers.
        </p>
        <button
          type="submit"
          className="rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white"
        >
          Complete & go live
        </button>
      </form>
    </PageShell>
  );
}

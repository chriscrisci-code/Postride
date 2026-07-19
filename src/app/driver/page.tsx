"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { PageShell } from "@/components/ui";
import { driverStatusLabel } from "@/lib/onboarding";
import { useSession } from "@/lib/session-store";

export default function DriverIndexPage() {
  const { user, isLiveDriver, startDriverApplication } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (isLiveDriver) router.replace("/driver/offers");
    else if (user && user.driver.status !== "NONE") {
      router.replace("/driver/onboarding");
    }
  }, [isLiveDriver, user, router]);

  if (isLiveDriver || (user && user.driver.status !== "NONE")) {
    return (
      <PageShell title="Driver">
        <p className="text-sm text-[var(--muted)]">Redirecting…</p>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Become a driver?"
      subtitle="Rider tools stay available. Driving unlocks after verification, background check, approval, and payout setup — bank details come last."
    >
      <div className="max-w-lg space-y-6">
        <p className="text-sm text-[var(--muted)]">
          You’ll upload license and passenger-liability insurance, run a
          background check, wait for platform review, then link a bank account
          via Stripe Connect. Personal “full coverage” alone is not enough for
          paid passengers.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              startDriverApplication();
              router.push("/driver/onboarding");
            }}
            className="rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-deep)]"
          >
            Yes — start driver onboarding
          </button>
          <Link
            href="/rider"
            className="rounded-md border border-[var(--line)] px-5 py-2.5 text-sm"
          >
            No — keep riding
          </Link>
        </div>
        {user ? (
          <p className="text-xs text-[var(--muted)]">
            Current status: {driverStatusLabel(user.driver.status)}
          </p>
        ) : null}
      </div>
    </PageShell>
  );
}

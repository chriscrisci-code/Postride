"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { PageShell } from "@/components/ui";
import { useSession } from "@/lib/session-store";

export default function BecomeDriverPage() {
  const { user, isLiveDriver, startDriverApplication } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (isLiveDriver) router.replace("/driver/offers");
    else if (
      user &&
      user.driver.status !== "NONE" &&
      user.driver.status !== "REJECTED"
    ) {
      router.replace("/driver/onboarding");
    }
  }, [isLiveDriver, user, router]);

  return (
    <PageShell
      title="Driver area is locked"
      subtitle="You’re signed in as a rider. Become a driver to unlock posting trips, matches, and the planner."
    >
      <div className="max-w-lg space-y-4">
        <p className="text-sm text-[var(--muted)]">
          Do you want to become a driver? You’ll complete onboarding (docs →
          background check → review → bank for payouts).
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              startDriverApplication();
              router.push("/driver/onboarding");
            }}
            className="rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white"
          >
            Yes — become a driver
          </button>
          <Link
            href="/rider"
            className="rounded-md border border-[var(--line)] px-5 py-2.5 text-sm"
          >
            Not now
          </Link>
        </div>
      </div>
    </PageShell>
  );
}

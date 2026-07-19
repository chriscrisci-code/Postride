"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppHeader, PageShell, StatusPill, DRIVER_CONTEXT, DRIVER_APPLICANT_CONTEXT } from "@/components/ui";
import { driverStatusLabel } from "@/lib/onboarding";
import { useSession } from "@/lib/session-store";

/** Paths allowed before LIVE (onboarding + become-a-driver). */
const OPEN_PATHS = [
  "/driver",
  "/driver/onboarding",
  "/driver/onboarding/payout",
  "/driver/become",
];

function pathAllowedWhileNotLive(pathname: string): boolean {
  return OPEN_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

export default function DriverLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoggedIn, isLiveDriver, hasPaymentMethod } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!isLoggedIn) {
      router.replace("/auth/login?next=/driver");
      return;
    }
    if (!hasPaymentMethod) {
      router.replace("/auth/payment?next=/driver");
      return;
    }
    if (!isLiveDriver && !pathAllowedWhileNotLive(pathname)) {
      router.replace("/driver/become");
    }
  }, [
    ready,
    isLoggedIn,
    hasPaymentMethod,
    isLiveDriver,
    pathname,
    router,
  ]);

  if (!ready || !isLoggedIn) {
    return (
      <PageShell title="Driver">
        <p className="text-sm text-[var(--muted)]">Checking account…</p>
      </PageShell>
    );
  }

  const contextItems = isLiveDriver
    ? DRIVER_CONTEXT
    : DRIVER_APPLICANT_CONTEXT;

  return (
    <>
      <AppHeader role="driver" contextItems={contextItems} />
      {!isLiveDriver && user ? (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-sm text-amber-950">
          Driver status:{" "}
          <StatusPill tone="warn">
            {driverStatusLabel(user.driver.status)}
          </StatusPill>
          {" · "}
          <Link href="/driver/onboarding" className="underline">
            Continue onboarding
          </Link>
          {" · Live tools unlock after payout setup"}
        </div>
      ) : null}
      {children}
    </>
  );
}

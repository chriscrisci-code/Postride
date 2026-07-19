"use client";

import Link from "next/link";
import { PageShell, StatusPill } from "@/components/ui";
import { DEMO_DRIVER_ID, useInbox } from "@/lib/inbox-store";

export default function DriverMatchesPage() {
  const {
    matches,
    setViewerId,
    driverRespondToMatch,
    pendingDriverMatches,
  } = useInbox();

  // Ensure demo viewer is driver when visiting this page
  if (typeof window !== "undefined") {
    // no-op: user switches via header
  }

  const history = matches.filter(
    (m) => m.driverId === DEMO_DRIVER_ID && m.status !== "PENDING_DRIVER",
  );

  return (
    <PageShell
      title="Match proposals"
      subtitle="Background matching found rider requests near your offered trips. You choose first — nothing is assigned."
      action={
        <button
          type="button"
          onClick={() => setViewerId(DEMO_DRIVER_ID)}
          className="text-sm text-[var(--muted)] hover:text-[var(--ink)]"
        >
          View as driver
        </button>
      }
    >
      <h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">
        Awaiting your reply
      </h2>
      <ul className="mb-10 divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {pendingDriverMatches.map((m) => (
          <li
            key={m.id}
            className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{m.requestSummary}</p>
                {m.isPreferred ? (
                  <StatusPill tone="good">Preferred rider</StatusPill>
                ) : (
                  <StatusPill>Anonymous rider</StatusPill>
                )}
              </div>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Fits your {m.offerSummary}. {m.reason}
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Expires {m.expiresAt.toLocaleString()}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => driverRespondToMatch(m.id, true)}
                className="rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white"
              >
                Accept share
              </button>
              <button
                type="button"
                onClick={() => driverRespondToMatch(m.id, false)}
                className="rounded-md border border-[var(--line)] px-4 py-2 text-sm"
              >
                Decline
              </button>
              <Link
                href={`/driver/offers/${m.rideOfferId}`}
                className="px-2 py-2 text-sm text-[var(--accent)]"
              >
                Trip
              </Link>
            </div>
          </li>
        ))}
        {pendingDriverMatches.length === 0 ? (
          <li className="py-8 text-sm text-[var(--muted)]">
            No pending proposals. When a rider posts near your corridor, it
            shows up here first.
          </li>
        ) : null}
      </ul>

      <h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">
        History
      </h2>
      <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {history.map((m) => (
          <li
            key={m.id}
            className="flex items-center justify-between gap-3 py-3 text-sm"
          >
            <span>
              {m.requestSummary} ↔ {m.offerSummary}
            </span>
            <StatusPill
              tone={
                m.status === "ACCEPTED"
                  ? "good"
                  : m.status.includes("DECLINED")
                    ? "neutral"
                    : "warn"
              }
            >
              {m.status.replace(/_/g, " ")}
            </StatusPill>
          </li>
        ))}
        {history.length === 0 ? (
          <li className="py-6 text-sm text-[var(--muted)]">No history yet.</li>
        ) : null}
      </ul>
    </PageShell>
  );
}

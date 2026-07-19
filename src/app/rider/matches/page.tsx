"use client";

import Link from "next/link";
import { AcceptedDriverCard } from "@/components/accepted-driver-card";
import { PageShell, StatusPill } from "@/components/ui";
import { DEMO_LIVE_DRIVER } from "@/lib/demo-driver";
import { DEMO_RIDER_ID, useInbox } from "@/lib/inbox-store";

export default function RiderMatchesPage() {
  const { matches, setViewerId, riderRespondToMatch, pendingRiderInvites } =
    useInbox();

  const history = matches.filter(
    (m) => m.riderId === DEMO_RIDER_ID && m.status !== "PENDING_RIDER",
  );
  const accepted = history.filter((m) => m.status === "ACCEPTED");

  return (
    <PageShell
      title="Shared trip invites"
      subtitle="Before you accept, the driver stays anonymous (unless preferred). After both sides confirm, you see who is driving."
      action={
        <button
          type="button"
          onClick={() => setViewerId(DEMO_RIDER_ID)}
          className="text-sm text-[var(--muted)] hover:text-[var(--ink)]"
        >
          View as rider
        </button>
      }
    >
      {accepted.length > 0 ? (
        <div className="mb-10 max-w-xl space-y-4">
          <h2 className="font-[family-name:var(--font-display)] text-2xl">
            Confirmed shares
          </h2>
          {accepted.map((m) => (
            <div key={m.id} className="space-y-2">
              <p className="text-sm text-[var(--muted)]">{m.offerSummary}</p>
              <AcceptedDriverCard tripAccepted />
              <Link
                href={`/rider/trips/${m.rideOfferId}`}
                className="text-sm text-[var(--accent)] hover:underline"
              >
                Open trip · claim seat / join mode
              </Link>
            </div>
          ))}
        </div>
      ) : null}

      <ul className="mb-10 divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {pendingRiderInvites.map((m) => (
          <li
            key={m.id}
            className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{m.offerSummary}</p>
                {m.isPreferred ? (
                  <StatusPill tone="good">Preferred driver</StatusPill>
                ) : (
                  <StatusPill>Identity after you accept</StatusPill>
                )}
              </div>
              <p className="mt-1 text-sm text-[var(--muted)]">{m.reason}</p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Vehicle on offer: {DEMO_LIVE_DRIVER.vehicleSummary} (name unlocks
                on accept)
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => riderRespondToMatch(m.id, true)}
                className="rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white"
              >
                Accept invite
              </button>
              <button
                type="button"
                onClick={() => riderRespondToMatch(m.id, false)}
                className="rounded-md border border-[var(--line)] px-4 py-2 text-sm"
              >
                Keep my request
              </button>
              <Link
                href={`/rider/trips/${m.rideOfferId}`}
                className="px-2 py-2 text-sm text-[var(--accent)]"
              >
                View trip
              </Link>
            </div>
          </li>
        ))}
        {pendingRiderInvites.length === 0 ? (
          <li className="py-8 text-sm text-[var(--muted)]">
            No invites yet. Post an airport request to trigger background
            matching.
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
              {m.offerSummary}
              {m.status === "ACCEPTED"
                ? ` · ${DEMO_LIVE_DRIVER.displayName}`
                : ""}
            </span>
            <StatusPill>{m.status.replace(/_/g, " ")}</StatusPill>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}

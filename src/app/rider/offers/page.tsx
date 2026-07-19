"use client";

import { PageShell, StatusPill } from "@/components/ui";
import { formatCents } from "@/lib/fare";
import { usePlanner } from "@/lib/planner-store";
import { formatTimeDelta } from "@/lib/trip-planner";

export default function RiderOffersPage() {
  const { offers, respondToOffer } = usePlanner();

  const pending = offers.filter((o) => o.status === "PENDING");
  const past = offers.filter((o) => o.status !== "PENDING");

  return (
    <PageShell
      title="Driver offers"
      subtitle="Time shifts and discounts from drivers building a trip plan. Declining leaves your listing unchanged. Accepting does not lock the ride until the driver confirms acceptance on the marketplace."
    >
      {pending.length === 0 && past.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">
          No offers yet. When a driver needs you a bit earlier/later — or offers
          a discount from their payout — it will show up here.
        </p>
      ) : null}

      {pending.length > 0 ? (
        <section className="mb-10">
          <h2 className="mb-4 font-[family-name:var(--font-display)] text-2xl">
            Pending
          </h2>
          <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {pending.map((offer) => (
              <li
                key={offer.id}
                className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">
                      {offer.pickupAreaLabel} → {offer.destinationAreaLabel}
                    </p>
                    <StatusPill tone="warn">Pending</StatusPill>
                  </div>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    From {offer.driverLabel}
                    {offer.proposedTimeDeltaMins !== 0
                      ? ` · pickup ${formatTimeDelta(offer.proposedTimeDeltaMins)} (${offer.proposedPickupAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })})`
                      : " · same pickup time"}
                  </p>
                  <p className="mt-2 text-sm">
                    {offer.discountCents > 0 ? (
                      <>
                        Fare{" "}
                        <span className="text-[var(--muted)] line-through">
                          {formatCents(offer.listFareCents)}
                        </span>{" "}
                        →{" "}
                        <span className="font-medium text-[var(--accent)]">
                          {formatCents(offer.listFareCents - offer.discountCents)}
                        </span>
                        <span className="text-[var(--muted)]">
                          {" "}
                          ({formatCents(offer.discountCents)} off from driver
                          payout)
                        </span>
                      </>
                    ) : (
                      <>List fare {formatCents(offer.listFareCents)} (no discount)</>
                    )}
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    Expires {offer.expiresAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => respondToOffer(offer.id, true)}
                    className="rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-deep)]"
                  >
                    Accept offer
                  </button>
                  <button
                    type="button"
                    onClick={() => respondToOffer(offer.id, false)}
                    className="rounded-md border border-[var(--line)] px-4 py-2 text-sm"
                  >
                    Decline
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {past.length > 0 ? (
        <section>
          <h2 className="mb-4 font-[family-name:var(--font-display)] text-2xl">
            History
          </h2>
          <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {past.map((offer) => (
              <li
                key={offer.id}
                className="flex items-center justify-between gap-4 py-4"
              >
                <p className="text-sm">
                  {offer.pickupAreaLabel} → {offer.destinationAreaLabel}
                </p>
                <StatusPill
                  tone={
                    offer.status === "ACCEPTED"
                      ? "good"
                      : offer.status === "DECLINED"
                        ? "neutral"
                        : "bad"
                  }
                >
                  {offer.status}
                </StatusPill>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </PageShell>
  );
}

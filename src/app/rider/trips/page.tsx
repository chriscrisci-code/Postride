"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PageShell, StatusPill } from "@/components/ui";
import { formatCents } from "@/lib/fare";
import { useOffers } from "@/lib/offer-store";

export default function RiderTripsPage() {
  const { offers } = useOffers();
  const [airportOnly, setAirportOnly] = useState(false);

  const list = useMemo(() => {
    return offers
      .filter((o) => o.status === "OPEN" && o.seatsRemaining > 0)
      .filter((o) => (airportOnly ? o.corridorTag === "airport" : true))
      .sort((a, b) => a.departsAt.getTime() - b.departsAt.getTime());
  }, [offers, airportOnly]);

  return (
    <PageShell
      title="Available trips"
      subtitle="Drivers post seats on trips they’re making. Claim a seat — meet at departure or request a door pickup."
      action={
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={airportOnly}
            onChange={(e) => setAirportOnly(e.target.checked)}
            className="size-4 accent-[var(--accent)]"
          />
          Airport only
        </label>
      }
    >
      <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {list.map((offer) => (
          <li
            key={offer.id}
            className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">
                  {offer.departureAreaLabel} → {offer.destinationAreaLabel}
                </p>
                {offer.corridorTag === "airport" ? (
                  <StatusPill tone="good">Airport</StatusPill>
                ) : null}
                {!offer.allowPersonalPickup ? (
                  <StatusPill>Meet only</StatusPill>
                ) : null}
              </div>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {offer.departsAt.toLocaleString()} · {offer.seatsRemaining} of{" "}
                {offer.seatCapacity} seats left · ★{" "}
                {offer.driverRatingAvg.toFixed(1)} ·{" "}
                {offer.driverCompletedRides} trips
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                {offer.vehicleSummary} · identities hidden
              </p>
            </div>
            <div className="flex items-center gap-4">
              <p className="font-[family-name:var(--font-display)] text-2xl">
                {formatCents(offer.seatFareCents)}
                <span className="text-sm font-sans text-[var(--muted)]">
                  /seat
                </span>
              </p>
              <Link
                href={`/rider/trips/${offer.id}`}
                className="rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-deep)]"
              >
                Claim seat
              </Link>
            </div>
          </li>
        ))}
        {list.length === 0 ? (
          <li className="py-10 text-center text-sm text-[var(--muted)]">
            No open trips match.
          </li>
        ) : null}
      </ul>
    </PageShell>
  );
}

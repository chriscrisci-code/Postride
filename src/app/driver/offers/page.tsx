"use client";

import Link from "next/link";
import { useMemo } from "react";
import { PageShell, StatusPill } from "@/components/ui";
import { formatCents } from "@/lib/fare";
import { useOffers } from "@/lib/offer-store";
import { meetsMinSeats, sequencePersonalPickups } from "@/lib/ride-offers";

export default function DriverOffersPage() {
  const { offers, getClaimsForOffer } = useOffers();

  const mine = useMemo(
    () => [...offers].sort((a, b) => a.departsAt.getTime() - b.departsAt.getTime()),
    [offers],
  );

  return (
    <PageShell
      title="My trip offers"
      subtitle="Post seats on trips you’re already making — airport vans, corridors, returns. Riders claim seats; you don’t get dispatched."
      action={
        <Link
          href="/driver/offers/new"
          className="rounded-md bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-deep)]"
        >
          Post a trip
        </Link>
      }
    >
      <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {mine.map((offer) => {
          const claims = getClaimsForOffer(offer.id).filter(
            (c) => c.status !== "CANCELLED",
          );
          const pickups = sequencePersonalPickups(offer, claims);
          const filled = offer.seatCapacity - offer.seatsRemaining;
          const minOk = meetsMinSeats(offer);

          return (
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
                  <StatusPill>{offer.status}</StatusPill>
                  {!minOk && offer.minSeatsToConfirm ? (
                    <StatusPill tone="warn">
                      Needs {offer.minSeatsToConfirm}+ seats
                    </StatusPill>
                  ) : null}
                </div>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {offer.departsAt.toLocaleString()} · {filled}/
                  {offer.seatCapacity} seats · {formatCents(offer.seatFareCents)}
                  /seat
                  {pickups.length > 0
                    ? ` · ${pickups.length} door pickup${pickups.length === 1 ? "" : "s"}`
                    : ""}
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {offer.vehicleSummary}
                </p>
              </div>
              <Link
                href={`/driver/offers/${offer.id}`}
                className="text-sm text-[var(--accent)] hover:underline"
              >
                Manage
              </Link>
            </li>
          );
        })}
      </ul>
    </PageShell>
  );
}

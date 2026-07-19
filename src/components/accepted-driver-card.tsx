"use client";

import { DEMO_LIVE_DRIVER } from "@/lib/demo-driver";
import { toPublicDriverCard } from "@/lib/anonymity";

/** Rider-facing card after a ride/seat is accepted. */
export function AcceptedDriverCard({
  tripAccepted = true,
  mutualFavorite = false,
}: {
  tripAccepted?: boolean;
  mutualFavorite?: boolean;
}) {
  const d = DEMO_LIVE_DRIVER;
  const card = toPublicDriverCard(
    {
      id: d.id,
      displayName: d.displayName,
      photoUrl: null,
      phone: d.phone,
      ratingAvg: d.ratingAvg,
      completedRides: d.completedRides,
    },
    {
      year: d.vehicle.year,
      make: d.vehicle.make,
      model: d.vehicle.model,
      color: d.vehicle.color,
      seatCapacity: d.vehicle.seatCapacity,
      licensePlate: d.vehicle.licensePlate,
    },
    mutualFavorite,
    tripAccepted,
  );

  if (!card.identityRevealed) {
    return (
      <div className="rounded-md border border-[var(--line)] bg-white/80 p-4 text-sm">
        <p className="font-medium">Driver</p>
        <p className="mt-1 text-[var(--muted)]">
          ★ {card.ratingAvg.toFixed(1)} · {card.completedRides} trips ·{" "}
          {card.vehicle
            ? `${card.vehicle.color} ${card.vehicle.year} ${card.vehicle.make} ${card.vehicle.model}`
            : "Vehicle TBD"}
        </p>
        <p className="mt-2 text-xs text-[var(--muted)]">
          Name and plate unlock when the ride is accepted.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-md border border-[var(--accent)]/30 bg-[var(--highlight)]/30 p-4">
      <p className="text-xs font-medium uppercase tracking-wider text-[var(--accent)]">
        Your driver
      </p>
      <p className="mt-1 font-[family-name:var(--font-display)] text-2xl">
        {card.displayName}
      </p>
      <p className="mt-1 text-sm text-[var(--muted)]">
        ★ {card.ratingAvg.toFixed(1)} · {card.completedRides} completed trips
      </p>
      {card.phone ? (
        <p className="mt-2 text-sm">
          <span className="text-[var(--muted)]">Phone </span>
          {card.phone}
        </p>
      ) : null}
      {card.vehicle ? (
        <div className="mt-3 border-t border-[var(--line)] pt-3 text-sm">
          <p className="font-medium">
            {card.vehicle.color} {card.vehicle.year} {card.vehicle.make}{" "}
            {card.vehicle.model}
          </p>
          <p className="text-[var(--muted)]">
            {card.vehicle.seatCapacity} seats
            {card.vehicle.licensePlate
              ? ` · Plate ${card.vehicle.licensePlate}`
              : ""}
          </p>
          <p className="mt-1 text-xs text-[var(--accent)]">
            Vehicle verified · commercial passenger coverage on file
          </p>
        </div>
      ) : null}
    </div>
  );
}

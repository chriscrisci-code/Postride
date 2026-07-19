"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { use, useMemo } from "react";
import { PageShell, StatusPill } from "@/components/ui";
import { formatCents } from "@/lib/fare";
import { useOffers } from "@/lib/offer-store";
import {
  meetsMinSeats,
  sequencePersonalPickups,
} from "@/lib/ride-offers";

const TripPlannerMap = dynamic(
  () =>
    import("@/components/trip-planner-map").then((m) => m.TripPlannerMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center text-sm text-[var(--muted)]">
        Loading map…
      </div>
    ),
  },
);

type Props = { params: Promise<{ id: string }> };

export default function DriverOfferDetailPage({ params }: Props) {
  const { id } = use(params);
  const { getOffer, getClaimsForOffer } = useOffers();
  const offer = getOffer(id);
  const claims = getClaimsForOffer(id).filter((c) => c.status !== "CANCELLED");

  const stops = useMemo(
    () => (offer ? sequencePersonalPickups(offer, claims) : []),
    [offer, claims],
  );

  if (!offer) {
    return (
      <PageShell title="Offer not found">
        <Link href="/driver/offers" className="text-[var(--accent)]">
          Back
        </Link>
      </PageShell>
    );
  }

  const filled = offer.seatCapacity - offer.seatsRemaining;
  const minOk = meetsMinSeats(offer);

  const mapPickups = [
    {
      id: "dep",
      lat: offer.departureLat,
      lng: offer.departureLng,
      label: offer.departureAreaLabel,
      sequence: 0,
    },
    ...stops.map((s) => ({
      id: s.claimId,
      lat: s.lat,
      lng: s.lng,
      label: s.label,
      sequence: s.sequence,
    })),
  ];
  const mapDropoffs = [
    {
      id: "dest",
      lat: offer.destinationLat,
      lng: offer.destinationLng,
      label: offer.destinationAreaLabel,
      sequence: stops.length + 1,
    },
  ];
  const path = [
    { lat: offer.departureLat, lng: offer.departureLng },
    ...stops.map((s) => ({ lat: s.lat, lng: s.lng })),
    { lat: offer.destinationLat, lng: offer.destinationLng },
  ];

  return (
    <PageShell
      title={`${offer.departureAreaLabel} → ${offer.destinationAreaLabel}`}
      subtitle="Personal pickups are sequenced nearest-first from departure. Meet-at-departure riders go to your posted start."
      action={
        <StatusPill tone={minOk ? "good" : "warn"}>
          {filled}/{offer.seatCapacity} seats
        </StatusPill>
      }
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Departs" value={offer.departsAt.toLocaleString()} />
        <Stat label="Per seat" value={formatCents(offer.seatFareCents)} />
        <Stat
          label="Confirm rule"
          value={
            offer.minSeatsToConfirm
              ? minOk
                ? `Met (${offer.minSeatsToConfirm}+)`
                : `Need ${offer.minSeatsToConfirm}+`
              : "No minimum"
          }
        />
      </div>

      <div className="mb-8 h-[300px] overflow-hidden rounded-md border border-[var(--line)] sm:h-[380px]">
        <TripPlannerMap
          pickups={mapPickups}
          dropoffs={mapDropoffs}
          path={path}
        />
      </div>

      <h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">
        Door pickups (planner)
      </h2>
      {stops.length === 0 ? (
        <p className="mb-8 text-sm text-[var(--muted)]">
          No personal pickups yet. Riders who choose “Pick me up” appear here in
          stop order.
        </p>
      ) : (
        <ol className="mb-8 divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {stops.map((s) => (
            <li
              key={s.claimId}
              className="flex justify-between gap-4 py-3 text-sm"
            >
              <span>
                <span className="mr-2 inline-flex size-6 items-center justify-center rounded-full bg-[var(--accent)] text-xs text-white">
                  {s.sequence}
                </span>
                {s.label} · {s.seats} seat{s.seats > 1 ? "s" : ""}
              </span>
              <span className="text-[var(--muted)]">
                ~
                {s.estimatedPickupAt.toLocaleTimeString([], {
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </span>
            </li>
          ))}
        </ol>
      )}

      <h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">
        All claims
      </h2>
      <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {claims.map((c) => (
          <li
            key={c.id}
            className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
          >
            <div>
              <StatusPill
                tone={c.joinMode === "PERSONAL_PICKUP" ? "warn" : "neutral"}
              >
                {c.joinMode === "PERSONAL_PICKUP"
                  ? "Pick me up"
                  : "Meet at departure"}
              </StatusPill>
              <span className="ml-2">
                {c.joinMode === "PERSONAL_PICKUP"
                  ? c.pickupLabel
                  : c.meetLabel}{" "}
                · {c.seats} seat{c.seats > 1 ? "s" : ""}
              </span>
            </div>
            <span className="font-medium">{formatCents(c.fareCents)}</span>
          </li>
        ))}
        {claims.length === 0 ? (
          <li className="py-6 text-sm text-[var(--muted)]">
            No seats claimed yet.
          </li>
        ) : null}
      </ul>

      {offer.returnOfferId ? (
        <p className="mt-6 text-sm">
          Paired return:{" "}
          <Link
            href={`/driver/offers/${offer.returnOfferId}`}
            className="text-[var(--accent)] hover:underline"
          >
            view return trip
          </Link>
        </p>
      ) : null}

      <Link
        href="/driver/offers"
        className="mt-8 inline-block text-sm text-[var(--muted)] hover:text-[var(--ink)]"
      >
        ← All offers
      </Link>
    </PageShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-t border-[var(--line)] pt-3">
      <p className="text-sm text-[var(--muted)]">{label}</p>
      <p className="mt-1 text-sm font-medium sm:text-base">{value}</p>
    </div>
  );
}

"use client";

import Link from "next/link";
import { use, useMemo, useState } from "react";
import { AcceptedDriverCard } from "@/components/accepted-driver-card";
import { PageShell, StatusPill } from "@/components/ui";
import { formatCents } from "@/lib/fare";
import { DEMO_RIDER_ID, useInbox } from "@/lib/inbox-store";
import { useOffers } from "@/lib/offer-store";
import {
  claimCost,
  type JoinMode,
} from "@/lib/ride-offers";

type Props = { params: Promise<{ id: string }> };

const PICKUP_PRESETS = [
  {
    label: "1420 N Milwaukee Ave (Wicker Park)",
    lat: 41.908,
    lng: -87.67,
  },
  {
    label: "2200 N Lincoln Ave (Lincoln Park)",
    lat: 41.922,
    lng: -87.65,
  },
  {
    label: "800 W Adams St (West Loop)",
    lat: 41.879,
    lng: -87.647,
  },
];

export default function ClaimSeatPage({ params }: Props) {
  const { id } = use(params);
  const { getOffer, claimSeat, getClaimsForOffer } = useOffers();
  const { notify, setViewerId } = useInbox();
  const offer = getOffer(id);

  const [joinMode, setJoinMode] = useState<JoinMode>("MEET_AT_DEPARTURE");
  const [seats, setSeats] = useState(1);
  const [pickupIdx, setPickupIdx] = useState(0);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pickup = PICKUP_PRESETS[pickupIdx];

  const cost = useMemo(() => {
    if (!offer) return null;
    return claimCost(
      offer,
      joinMode,
      seats,
      joinMode === "PERSONAL_PICKUP"
        ? { lat: pickup.lat, lng: pickup.lng }
        : undefined,
    );
  }, [offer, joinMode, seats, pickup]);

  if (!offer) {
    return (
      <PageShell title="Trip not found">
        <Link href="/rider/trips" className="text-[var(--accent)]">
          Back to trips
        </Link>
      </PageShell>
    );
  }

  const myClaims = getClaimsForOffer(id).filter(
    (c) => c.riderId === "rider_demo" && c.status !== "CANCELLED",
  );

  function submit() {
    setError(null);
    setResult(null);
    const res = claimSeat({
      offerId: id,
      seats,
      joinMode,
      pickupLabel: joinMode === "PERSONAL_PICKUP" ? pickup.label : undefined,
      pickup:
        joinMode === "PERSONAL_PICKUP"
          ? { lat: pickup.lat, lng: pickup.lng }
          : undefined,
    });
    if (!res.ok) {
      setError(res.reason);
      return;
    }
    setViewerId(DEMO_RIDER_ID);
    notify({
      userId: DEMO_RIDER_ID,
      kind: "SEAT_CLAIMED",
      title: "Seat claimed",
      body:
        joinMode === "MEET_AT_DEPARTURE"
          ? `Meet at ${offer!.departureLabel}.`
          : `Pickup at ${pickup.label}.`,
      href: `/rider/trips/${id}`,
    });
    notify({
      userId: offer!.driverId,
      kind: "SEAT_CLAIMED",
      title: "New seat on your trip",
      body: `${seats} seat(s) claimed · ${joinMode === "PERSONAL_PICKUP" ? "door pickup" : "meet at departure"}.`,
      href: `/driver/offers/${id}`,
    });
    setResult(
      joinMode === "MEET_AT_DEPARTURE"
        ? `Seat claimed. Meet at ${offer!.departureLabel}.`
        : `Seat claimed. Driver will pick you up at ${pickup.label}.`,
    );
  }

  return (
    <PageShell
      title={`${offer.departureAreaLabel} → ${offer.destinationAreaLabel}`}
      subtitle="How do you want to join this trip?"
    >
      <div className="mb-6 text-sm text-[var(--muted)]">
        {offer.departsAt.toLocaleString()} · {offer.seatsRemaining} seats left ·{" "}
        {offer.vehicleSummary} · Driver ★ {offer.driverRatingAvg.toFixed(1)}
      </div>

      {offer.notes ? (
        <p className="mb-6 rounded-md border border-[var(--line)] bg-white/80 px-4 py-3 text-sm">
          {offer.notes}
        </p>
      ) : null}

      <fieldset className="mb-6 grid gap-3">
        <legend className="mb-2 text-sm font-medium">Join mode</legend>

        <label
          className={`flex cursor-pointer gap-3 rounded-md border px-4 py-3 ${
            joinMode === "MEET_AT_DEPARTURE"
              ? "border-[var(--accent)] bg-[var(--highlight)]/40"
              : "border-[var(--line)] bg-white/80"
          }`}
        >
          <input
            type="radio"
            name="join"
            checked={joinMode === "MEET_AT_DEPARTURE"}
            onChange={() => setJoinMode("MEET_AT_DEPARTURE")}
            className="mt-1 accent-[var(--accent)]"
          />
          <span>
            <span className="block font-medium">Meet at departure</span>
            <span className="mt-0.5 block text-sm text-[var(--muted)]">
              Go to {offer.departureLabel}. No door pickup — lowest fare.
            </span>
          </span>
        </label>

        <label
          className={`flex cursor-pointer gap-3 rounded-md border px-4 py-3 ${
            !offer.allowPersonalPickup ? "opacity-50" : ""
          } ${
            joinMode === "PERSONAL_PICKUP"
              ? "border-[var(--accent)] bg-[var(--highlight)]/40"
              : "border-[var(--line)] bg-white/80"
          }`}
        >
          <input
            type="radio"
            name="join"
            checked={joinMode === "PERSONAL_PICKUP"}
            disabled={!offer.allowPersonalPickup}
            onChange={() => setJoinMode("PERSONAL_PICKUP")}
            className="mt-1 accent-[var(--accent)]"
          />
          <span>
            <span className="block font-medium">Pick me up</span>
            <span className="mt-0.5 block text-sm text-[var(--muted)]">
              {offer.allowPersonalPickup
                ? "Driver adds your address as a stop. Small objective surcharge for the detour."
                : "This trip is meet-at-departure only."}
            </span>
          </span>
        </label>
      </fieldset>

      {joinMode === "PERSONAL_PICKUP" && offer.allowPersonalPickup ? (
        <label className="mb-6 grid gap-1 text-sm">
          <span className="font-medium">Pickup address</span>
          <select
            value={pickupIdx}
            onChange={(e) => setPickupIdx(Number(e.target.value))}
            className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
          >
            {PICKUP_PRESETS.map((p, i) => (
              <option key={p.label} value={i}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <label className="mb-6 grid max-w-xs gap-1 text-sm">
        <span className="font-medium">Seats</span>
        <input
          type="number"
          min={1}
          max={offer.seatsRemaining}
          value={seats}
          onChange={(e) => setSeats(Number(e.target.value))}
          className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
        />
      </label>

      {cost ? (
        <div className="mb-6 rounded-md border border-[var(--line)] bg-white/80 p-4">
          <p className="text-sm font-medium">You pay</p>
          <p className="font-[family-name:var(--font-display)] text-3xl">
            {formatCents(cost.fareCents)}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {formatCents(offer.seatFareCents)} × {seats} seat
            {seats > 1 ? "s" : ""}
            {cost.pickupSurchargeCents > 0
              ? ` + ${formatCents(cost.pickupSurchargeCents)} pickup surcharge`
              : ""}
            . Platform fee {formatCents(cost.platformFeeCents)}.
          </p>
        </div>
      ) : null}

      {error ? <p className="mb-4 text-sm text-rose-800">{error}</p> : null}
      {result ? (
        <div className="mb-6 space-y-4">
          <p className="text-sm text-[var(--accent)]">{result}</p>
          <AcceptedDriverCard tripAccepted />
        </div>
      ) : null}

      {myClaims.length > 0 && !result ? (
        <div className="mb-6 max-w-xl">
          <AcceptedDriverCard tripAccepted />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={submit}
          className="rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-deep)]"
        >
          Confirm seat
        </button>
        <Link href="/rider/trips" className="px-5 py-2.5 text-sm text-[var(--muted)]">
          Cancel
        </Link>
      </div>

      {myClaims.length > 0 ? (
        <div className="mt-10">
          <h2 className="mb-2 font-[family-name:var(--font-display)] text-xl">
            Your claims on this trip
          </h2>
          <ul className="text-sm text-[var(--muted)]">
            {myClaims.map((c) => (
              <li key={c.id} className="py-1">
                <StatusPill>
                  {c.joinMode === "PERSONAL_PICKUP"
                    ? "Pick me up"
                    : "Meet at departure"}
                </StatusPill>{" "}
                {formatCents(c.fareCents)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {offer.returnOfferId ? (
        <p className="mt-8 text-sm">
          This driver also posted a return:{" "}
          <Link
            href={`/rider/trips/${offer.returnOfferId}`}
            className="text-[var(--accent)] hover:underline"
          >
            claim a seat back
          </Link>
        </p>
      ) : null}
    </PageShell>
  );
}

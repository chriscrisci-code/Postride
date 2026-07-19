"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { PageShell } from "@/components/ui";
import { formatCents } from "@/lib/fare";
import { DEMO_DRIVER_ID, useInbox } from "@/lib/inbox-store";
import { useOffers } from "@/lib/offer-store";
import {
  calculateCorridorTripFare,
  calculateSeatFare,
} from "@/lib/ride-offers";

const PRESETS = {
  airport_out: {
    departureLabel: "Downtown Transit Hub",
    departureAreaLabel: "Downtown",
    departureLat: 41.8781,
    departureLng: -87.6298,
    destinationLabel: "Airport Terminal 2 curb",
    destinationAreaLabel: "Airport",
    destinationLat: 41.9742,
    destinationLng: -87.9073,
    miles: 48,
    mins: 62,
    corridorTag: "airport" as string | null,
    seats: 6,
  },
  airport_return: {
    departureLabel: "Airport Terminal 2 arrivals",
    departureAreaLabel: "Airport",
    departureLat: 41.9742,
    departureLng: -87.9073,
    destinationLabel: "Downtown Transit Hub",
    destinationAreaLabel: "Downtown",
    destinationLat: 41.8781,
    destinationLng: -87.6298,
    miles: 48,
    mins: 58,
    corridorTag: "airport" as string | null,
    seats: 6,
  },
};

export default function NewOfferPage() {
  const { createOffer, linkReturnOffer, offers } = useOffers();
  const { notify, setViewerId } = useInbox();
  const router = useRouter();

  const [preset, setPreset] = useState<"airport_out" | "airport_return" | "custom">(
    "airport_out",
  );
  const [departsAt, setDepartsAt] = useState("2026-07-23T05:40");
  const [seats, setSeats] = useState(6);
  const [allowPersonalPickup, setAllowPersonalPickup] = useState(true);
  const [minSeats, setMinSeats] = useState("3");
  const [notes, setNotes] = useState("");
  const [pairReturn, setPairReturn] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  const route = PRESETS[preset === "custom" ? "airport_out" : preset];

  const fare = useMemo(() => {
    const trip = calculateCorridorTripFare({
      distanceMiles: route.miles,
      durationMinutes: route.mins,
    });
    const seat = calculateSeatFare(trip.totalCents, seats);
    return { trip, seat };
  }, [route, seats]);

  function submit() {
    setViewerId(DEMO_DRIVER_ID);
    const offer = createOffer({
      vehicleSummary: "Your van · verified",
      departureLabel: route.departureLabel,
      departureAreaLabel: route.departureAreaLabel,
      departureLat: route.departureLat,
      departureLng: route.departureLng,
      destinationLabel: route.destinationLabel,
      destinationAreaLabel: route.destinationAreaLabel,
      destinationLat: route.destinationLat,
      destinationLng: route.destinationLng,
      departsAt: new Date(departsAt),
      flexibleWindowMins: 10,
      seatCapacity: seats,
      allowPersonalPickup,
      maxPickupDetourMins: allowPersonalPickup ? 35 : 0,
      minSeatsToConfirm: minSeats ? Number(minSeats) : null,
      notes: notes || null,
      corridorTag: route.corridorTag,
      estimatedDistanceMiles: route.miles,
      estimatedDurationMins: route.mins,
      tripFareCents: fare.trip.totalCents,
      personalPickupSurchargeCents: 0,
    });

    if (pairReturn && preset === "airport_out") {
      const ret = PRESETS.airport_return;
      const retFare = calculateCorridorTripFare({
        distanceMiles: ret.miles,
        durationMinutes: ret.mins,
      });
      const returnDepart = new Date(new Date(departsAt).getTime() + 5.5 * 60 * 60 * 1000);
      const returnOffer = createOffer({
        vehicleSummary: "Your van · verified",
        departureLabel: ret.departureLabel,
        departureAreaLabel: ret.departureAreaLabel,
        departureLat: ret.departureLat,
        departureLng: ret.departureLng,
        destinationLabel: ret.destinationLabel,
        destinationAreaLabel: ret.destinationAreaLabel,
        destinationLat: ret.destinationLat,
        destinationLng: ret.destinationLng,
        departsAt: returnDepart,
        flexibleWindowMins: 20,
        seatCapacity: seats,
        allowPersonalPickup,
        maxPickupDetourMins: allowPersonalPickup ? 40 : 0,
        minSeatsToConfirm: 2,
        notes: "Paired return from airport.",
        corridorTag: "airport",
        estimatedDistanceMiles: ret.miles,
        estimatedDurationMins: ret.mins,
        tripFareCents: retFare.totalCents,
        personalPickupSurchargeCents: 0,
      });
      linkReturnOffer(offer.id, returnOffer.id);
      setMsg("Outbound + return posted.");
      notify({
        userId: DEMO_DRIVER_ID,
        kind: "OFFER_POSTED",
        title: "Outbound + return posted",
        body: `${offer.departureAreaLabel} → ${offer.destinationAreaLabel} and return are live.`,
        href: `/driver/offers/${offer.id}`,
      });
    } else {
      notify({
        userId: DEMO_DRIVER_ID,
        kind: "OFFER_POSTED",
        title: "Trip offer live",
        body: `${offer.departureAreaLabel} → ${offer.destinationAreaLabel} is open for seats.`,
        href: `/driver/offers/${offer.id}`,
      });
    }

    router.push(`/driver/offers/${offer.id}`);
  }

  return (
    <PageShell
      title="Post a trip"
      subtitle="Offer seats on a trip you’re making. Especially powerful for long corridors like the airport — fill the van, then fill the return."
    >
      {msg ? <p className="mb-4 text-sm text-[var(--accent)]">{msg}</p> : null}

      <div className="grid max-w-xl gap-5">
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Route preset</span>
          <select
            value={preset}
            onChange={(e) => setPreset(e.target.value as typeof preset)}
            className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
          >
            <option value="airport_out">Town → Airport</option>
            <option value="airport_return">Airport → Town</option>
          </select>
        </label>

        <div className="rounded-md border border-[var(--line)] bg-white/80 p-4 text-sm">
          <p className="font-medium">
            {route.departureAreaLabel} → {route.destinationAreaLabel}
          </p>
          <p className="mt-1 text-[var(--muted)]">
            {route.miles} mi · ~{route.mins} min
          </p>
        </div>

        <label className="grid gap-1 text-sm">
          <span className="font-medium">Departs</span>
          <input
            type="datetime-local"
            value={departsAt}
            onChange={(e) => setDepartsAt(e.target.value)}
            className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
          />
        </label>

        <label className="grid gap-1 text-sm">
          <span className="font-medium">Seats offered</span>
          <input
            type="number"
            min={1}
            max={8}
            value={seats}
            onChange={(e) => setSeats(Number(e.target.value))}
            className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
          />
        </label>

        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={allowPersonalPickup}
            onChange={(e) => setAllowPersonalPickup(e.target.checked)}
            className="size-4 accent-[var(--accent)]"
          />
          Allow “Pick me up” (door pickup stops)
        </label>

        {preset === "airport_out" ? (
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={pairReturn}
              onChange={(e) => setPairReturn(e.target.checked)}
              className="size-4 accent-[var(--accent)]"
            />
            Also post return trip (~5.5h later) so the hour back isn’t empty
          </label>
        ) : null}

        <label className="grid gap-1 text-sm">
          <span className="font-medium">Min seats to confirm (optional)</span>
          <input
            value={minSeats}
            onChange={(e) => setMinSeats(e.target.value)}
            placeholder="e.g. 3"
            className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
          />
        </label>

        <label className="grid gap-1 text-sm">
          <span className="font-medium">Notes</span>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
            placeholder="Luggage, curb side, etc."
          />
        </label>

        <div className="rounded-md border border-[var(--line)] bg-white/80 p-4">
          <p className="text-sm font-medium">Per-seat fare</p>
          <p className="font-[family-name:var(--font-display)] text-3xl">
            {formatCents(fare.seat.seatFareCents)}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            From corridor trip {formatCents(fare.trip.totalCents)} ÷ {seats} seats.
            Objective — not negotiated.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={submit}
            className="rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-deep)]"
          >
            Publish offer
          </button>
          <Link href="/driver/offers" className="px-5 py-2.5 text-sm text-[var(--muted)]">
            Cancel
          </Link>
        </div>

        <p className="text-xs text-[var(--muted)]">
          {offers.length} offers in demo store
        </p>
      </div>
    </PageShell>
  );
}

"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PageShell } from "@/components/ui";
import { calculateFare, formatCents } from "@/lib/fare";
import { DEMO_RIDER_ID, useInbox } from "@/lib/inbox-store";

export default function NewRidePage() {
  const { postRideRequest, setViewerId } = useInbox();
  const [dest, setDest] = useState<"airport" | "university">("airport");
  const [date, setDate] = useState("2026-07-22");
  const [time, setTime] = useState("05:50");
  const [windowMins, setWindowMins] = useState(40);
  const [passengers, setPassengers] = useState(1);
  const [msg, setMsg] = useState<string | null>(null);

  const preview = useMemo(
    () =>
      calculateFare({
        distanceMiles: dest === "airport" ? 48 : 12.4,
        durationMinutes: dest === "airport" ? 62 : 28,
        fuelPricePerGallon: 3.65,
        passengerCount: passengers,
      }),
    [dest, passengers],
  );

  function publish() {
    setViewerId(DEMO_RIDER_ID);
    const desiredPickupAt = new Date(`${date}T${time}:00`);
    const result = postRideRequest({
      id: `req_${Date.now()}`,
      riderId: DEMO_RIDER_ID,
      pickupAreaLabel: dest === "airport" ? "Downtown" : "Westside",
      destinationAreaLabel: dest === "airport" ? "Airport" : "University",
      pickupLat: 41.8781,
      pickupLng: -87.6298,
      destinationLat: dest === "airport" ? 41.9742 : 41.87,
      destinationLng: dest === "airport" ? -87.9073 : -87.65,
      desiredPickupAt,
      flexibleWindowMins: windowMins,
      passengerCount: passengers,
      corridorHint: dest === "airport" ? "airport" : null,
    });

    if (result.matchesCreated > 0) {
      setMsg(
        `Posted. Background match found ${result.matchesCreated} trip offer${result.matchesCreated === 1 ? "" : "s"} — drivers notified first (preferred first). Switch to Driver → Matches.`,
      );
    } else {
      setMsg(
        "Posted to the marketplace. No matching driver offers right now — drivers can still browse your request.",
      );
    }
  }

  return (
    <PageShell
      title="Post a ride request"
      subtitle="Your listing goes live immediately. In the background we look for driver trip offers on the same corridor and time — drivers choose first."
    >
      {msg ? (
        <div className="mb-6 rounded-md border border-[var(--line)] bg-white/80 px-4 py-3 text-sm text-[var(--accent)]">
          {msg}{" "}
          <Link href="/driver/matches" className="underline">
            Open matches
          </Link>
        </div>
      ) : null}

      <div className="grid max-w-2xl gap-6">
        <label className="grid gap-2 text-sm">
          <span className="font-medium">Destination corridor</span>
          <select
            value={dest}
            onChange={(e) => setDest(e.target.value as typeof dest)}
            className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
          >
            <option value="airport">Airport (matches van offers)</option>
            <option value="university">University</option>
          </select>
        </label>

        <div className="grid gap-6 sm:grid-cols-2">
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Date</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
            />
          </label>
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Time</span>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
            />
          </label>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Flexible window (min)</span>
            <input
              type="number"
              value={windowMins}
              onChange={(e) => setWindowMins(Number(e.target.value))}
              className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
            />
          </label>
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Passengers</span>
            <input
              type="number"
              min={1}
              value={passengers}
              onChange={(e) => setPassengers(Number(e.target.value))}
              className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
            />
          </label>
        </div>

        <div className="rounded-md border border-[var(--line)] bg-white/80 p-4">
          <p className="text-sm font-medium">Estimated fare</p>
          <p className="font-[family-name:var(--font-display)] text-3xl">
            {formatCents(preview.totalCents)}
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={publish}
            className="rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-deep)]"
          >
            Publish listing
          </button>
          <Link href="/rider" className="px-5 py-2.5 text-sm text-[var(--muted)]">
            Cancel
          </Link>
        </div>
      </div>
    </PageShell>
  );
}

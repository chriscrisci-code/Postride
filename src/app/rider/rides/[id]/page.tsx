"use client";

import Link from "next/link";
import { use } from "react";
import { AcceptedDriverCard } from "@/components/accepted-driver-card";
import { PageShell, StatusPill } from "@/components/ui";
import { DEMO_RIDER_RIDES } from "@/lib/demo-data";
import { formatCents } from "@/lib/fare";

type Props = { params: Promise<{ id: string }> };

export default function RideDetailPage({ params }: Props) {
  const { id } = use(params);
  const ride = DEMO_RIDER_RIDES.find((r) => r.id === id) ?? DEMO_RIDER_RIDES[0];
  const accepted = ride.status === "ACCEPTED" && Boolean(ride.driverId);

  return (
    <PageShell
      title={`${ride.pickupAreaLabel} → ${ride.destinationAreaLabel}`}
      subtitle={
        accepted
          ? "Your ride is accepted — driver identity and vehicle are visible for this trip."
          : "On the marketplace, drivers see area and time — not your name — until the ride is accepted or you’re mutual favorites."
      }
      action={
        <StatusPill tone={accepted ? "good" : ride.status === "OPEN" ? "good" : "neutral"}>
          {ride.status}
        </StatusPill>
      }
    >
      <dl className="mb-8 grid max-w-xl gap-4 text-sm">
        <Row label="Pickup" value={ride.pickupLabel} />
        <Row label="Destination" value={ride.destinationLabel} />
        <Row
          label="When"
          value={`${new Date(ride.desiredPickupAt).toLocaleString()} (±${ride.flexibleWindowMins} min)`}
        />
        <Row label="Passengers" value={String(ride.passengerCount)} />
        <Row label="Fare" value={formatCents(ride.estimatedFareCents)} />
        <Row label="Posted ahead" value={`${ride.hoursInAdvance} hours`} />
      </dl>

      {accepted ? (
        <div className="mb-8 max-w-xl">
          <AcceptedDriverCard tripAccepted />
        </div>
      ) : (
        <p className="mb-8 max-w-xl text-sm text-[var(--muted)]">
          Waiting for a driver to accept. You’ll see their name, phone, and
          verified vehicle here once they do.
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        {!accepted ? (
          <button
            type="button"
            className="rounded-md border border-[var(--line)] bg-white px-4 py-2 text-sm hover:border-[var(--accent)]"
          >
            Edit
          </button>
        ) : null}
        <button
          type="button"
          className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-800"
        >
          Cancel ride
        </button>
        <Link href="/rider" className="px-4 py-2 text-sm text-[var(--muted)]">
          Back
        </Link>
      </div>

      <p className="mt-12 max-w-lg text-sm text-[var(--muted)]">
        Live tracking starts only after your driver begins traveling to pickup —
        not at acceptance.
      </p>
    </PageShell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-3">
      <dt className="text-[var(--muted)]">{label}</dt>
      <dd className="text-right font-medium text-[var(--ink)]">{value}</dd>
    </div>
  );
}

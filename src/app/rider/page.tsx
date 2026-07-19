import Link from "next/link";
import { PageShell, StatusPill } from "@/components/ui";
import { DEMO_LIVE_DRIVER } from "@/lib/demo-driver";
import { DEMO_RIDER_RIDES } from "@/lib/demo-data";
import { formatCents } from "@/lib/fare";

export default function RiderHomePage() {
  return (
    <PageShell
      title="Your posted rides"
      subtitle="Post early — drivers plan around listings posted well in advance. When accepted, you’ll see your driver’s name and vehicle."
      action={
        <Link
          href="/rider/rides/new"
          className="rounded-md bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-deep)]"
        >
          Post a ride
        </Link>
      }
    >
      <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {DEMO_RIDER_RIDES.map((ride) => {
          const accepted = ride.status === "ACCEPTED" && ride.driverId;
          return (
            <li
              key={ride.id}
              className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium text-[var(--ink)]">
                    {ride.pickupAreaLabel} → {ride.destinationAreaLabel}
                  </p>
                  <StatusPill tone={ride.status === "OPEN" ? "good" : "neutral"}>
                    {ride.status}
                  </StatusPill>
                </div>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {new Date(ride.desiredPickupAt).toLocaleString()} · ±
                  {ride.flexibleWindowMins} min · {ride.passengerCount} passenger
                  {ride.passengerCount > 1 ? "s" : ""}
                </p>
                {accepted ? (
                  <p className="mt-1 text-sm text-[var(--accent)]">
                    Driver: {DEMO_LIVE_DRIVER.displayName} ·{" "}
                    {DEMO_LIVE_DRIVER.vehicle.color}{" "}
                    {DEMO_LIVE_DRIVER.vehicle.make}{" "}
                    {DEMO_LIVE_DRIVER.vehicle.model} ·{" "}
                    {DEMO_LIVE_DRIVER.vehicle.licensePlate}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-[var(--accent)]">
                    Posted {ride.hoursInAdvance}h ahead
                  </p>
                )}
              </div>
              <div className="flex items-center gap-4">
                <p className="font-[family-name:var(--font-display)] text-xl">
                  {formatCents(ride.estimatedFareCents)}
                </p>
                <Link
                  href={`/rider/rides/${ride.id}`}
                  className="text-sm text-[var(--accent)] hover:underline"
                >
                  View
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </PageShell>
  );
}

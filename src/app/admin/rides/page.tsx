import { PageShell, StatusPill } from "@/components/ui";
import { DEMO_RIDER_RIDES } from "@/lib/demo-data";
import { formatCents } from "@/lib/fare";

export default function AdminRidesPage() {
  return (
    <PageShell
      title="Rides"
      subtitle="Review marketplace activity, handle disputes, and intervene when needed."
    >
      <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {DEMO_RIDER_RIDES.map((ride) => (
          <li
            key={ride.id}
            className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-medium">
                {ride.pickupAreaLabel} → {ride.destinationAreaLabel}
              </p>
              <p className="text-sm text-[var(--muted)]">
                {new Date(ride.desiredPickupAt).toLocaleString()} ·{" "}
                {formatCents(ride.estimatedFareCents)}
              </p>
            </div>
            <StatusPill
              tone={ride.status === "OPEN" ? "good" : "neutral"}
            >
              {ride.status}
            </StatusPill>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}

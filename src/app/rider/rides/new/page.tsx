import Link from "next/link";
import { PageShell } from "@/components/ui";
import { calculateFare, formatCents } from "@/lib/fare";

export default function NewRidePage() {
  const preview = calculateFare({
    distanceMiles: 12.4,
    durationMinutes: 28,
    fuelPricePerGallon: 3.65,
    passengerCount: 1,
  });

  return (
    <PageShell
      title="Post a ride"
      subtitle="Drivers never get dispatched — they find your listing in the marketplace. Post early for better coverage."
    >
      <form className="grid max-w-2xl gap-6">
        <Field label="Pickup location" name="pickup" placeholder="Address or place" />
        <Field
          label="Destination"
          name="destination"
          placeholder="Where are you going?"
        />
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Desired pickup date" name="date" type="date" />
          <Field label="Desired pickup time" name="time" type="time" />
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field
            label="Flexible window (minutes)"
            name="window"
            type="number"
            defaultValue="30"
          />
          <Field
            label="Passengers"
            name="passengers"
            type="number"
            defaultValue="1"
          />
        </div>
        <label className="grid gap-2 text-sm">
          <span className="font-medium text-[var(--ink)]">Notes (optional)</span>
          <textarea
            name="notes"
            rows={3}
            className="rounded-md border border-[var(--line)] bg-white px-3 py-2 text-[var(--ink)] outline-none focus:border-[var(--accent)]"
            placeholder="Luggage, gate code, etc."
          />
        </label>

        <div className="rounded-md border border-[var(--line)] bg-white/80 p-4">
          <p className="text-sm font-medium text-[var(--ink)]">Estimated fare</p>
          <p className="mt-1 font-[family-name:var(--font-display)] text-3xl">
            {formatCents(preview.totalCents)}
          </p>
          <p className="mt-2 text-xs text-[var(--muted)]">
            Based on distance, time, and current fuel — not negotiated. Platform fee{" "}
            {formatCents(preview.platformFeeCents)}; driver receives{" "}
            {formatCents(preview.driverPayoutCents)}.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            className="rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-deep)]"
          >
            Publish listing
          </button>
          <Link
            href="/rider"
            className="rounded-md px-5 py-2.5 text-sm text-[var(--muted)] hover:text-[var(--ink)]"
          >
            Cancel
          </Link>
        </div>
      </form>
    </PageShell>
  );
}

function Field({
  label,
  name,
  type = "text",
  placeholder,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  defaultValue?: string;
}) {
  return (
    <label className="grid gap-2 text-sm">
      <span className="font-medium text-[var(--ink)]">{label}</span>
      <input
        name={name}
        type={type}
        placeholder={placeholder}
        defaultValue={defaultValue}
        className="rounded-md border border-[var(--line)] bg-white px-3 py-2 text-[var(--ink)] outline-none focus:border-[var(--accent)]"
      />
    </label>
  );
}

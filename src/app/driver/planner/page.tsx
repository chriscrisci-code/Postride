"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PageShell, StatusPill } from "@/components/ui";
import { formatCents } from "@/lib/fare";
import { usePlanner } from "@/lib/planner-store";
import {
  applyDriverFundedDiscount,
  effectivePickupAt,
  estimatedDropoffAt,
  formatTimeDelta,
  isTimeWithinFlexibleWindow,
  legMapPoints,
  suggestTimeDeltaMins,
  validatePlan,
} from "@/lib/trip-planner";

const TripPlannerMap = dynamic(
  () =>
    import("@/components/trip-planner-map").then((m) => m.TripPlannerMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center bg-[var(--mist)] text-sm text-[var(--muted)]">
        Loading map…
      </div>
    ),
  },
);

export default function TripPlannerPage() {
  const {
    planDate,
    setPlanDate,
    planDayCounts,
    legs,
    syncNotice,
    clearSyncNotice,
    removeLeg,
    moveLeg,
    updateLegProposal,
    sendOffer,
    simulateRideTaken,
  } = usePlanner();

  const [message, setMessage] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const weekDays = useMemo(() => {
    const start = new Date(planDate);
    start.setDate(start.getDate() - start.getDay()); // Sunday start
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      return { date: d, key, count: planDayCounts[key] ?? 0 };
    });
  }, [planDate, planDayCounts]);

  const activeLegs = useMemo(
    () =>
      [...legs]
        .filter((l) => l.status !== "REMOVED" && l.status !== "UNAVAILABLE")
        .sort((a, b) => a.sequence - b.sequence),
    [legs],
  );

  const validation = useMemo(
    () => validatePlan(activeLegs, planDate),
    [activeLegs, planDate],
  );

  const mapData = useMemo(() => legMapPoints(activeLegs), [activeLegs]);

  const dateLabel = planDate.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  function onSendOffer(legId: string) {
    const result = sendOffer(legId);
    if (!result.ok) {
      setMessage(result.reason);
      return;
    }
    setMessage("Offer sent to rider. Ride stays open — no soft-hold.");
    setEditingId(null);
  }

  function applySuggestedTime(legId: string) {
    const ordered = activeLegs;
    const idx = ordered.findIndex((l) => l.id === legId);
    if (idx <= 0) return;
    const prev = ordered[idx - 1];
    const leg = ordered[idx];
    const gap = validation.gaps.find((g) => g.toLegId === legId);
    const deadhead = gap?.deadheadMins ?? 0;
    const delta = suggestTimeDeltaMins(
      leg,
      estimatedDropoffAt(prev),
      deadhead,
    );
    if (delta == null) {
      setMessage("Connection already fits — no time shift needed.");
      return;
    }
    const proposed = new Date(
      leg.ride.desiredPickupAt.getTime() + delta * 60 * 1000,
    );
    updateLegProposal(legId, { proposedPickupAt: proposed });
    setEditingId(legId);
    setMessage(
      `Suggested pickup ${formatTimeDelta(delta)} (${proposed.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}).`,
    );
  }

  return (
    <PageShell
      title="Trip planner"
      subtitle={`Plan your day — and days ahead. Same-day span max 8 hours. Accepting rides adds legs here; if another driver takes one, it disappears.`}
      action={
        <Link
          href="/driver/marketplace"
          className="rounded-md bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-deep)]"
        >
          Add from marketplace
        </Link>
      }
    >
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {weekDays.map(({ date, key, count }) => {
          const selected =
            date.getFullYear() === planDate.getFullYear() &&
            date.getMonth() === planDate.getMonth() &&
            date.getDate() === planDate.getDate();
          return (
            <button
              key={key}
              type="button"
              onClick={() => setPlanDate(date)}
              className={`min-w-[4.5rem] rounded-md border px-2 py-2 text-center text-xs transition-colors ${
                selected
                  ? "border-[var(--accent)] bg-[var(--highlight)]/50"
                  : "border-[var(--line)] bg-white/80 hover:border-[var(--accent)]"
              }`}
            >
              <div className="font-medium">
                {date.toLocaleDateString(undefined, { weekday: "short" })}
              </div>
              <div className="text-[var(--muted)]">{date.getDate()}</div>
              {count > 0 ? (
                <div className="mt-1 text-[var(--accent)]">{count} leg{count === 1 ? "" : "s"}</div>
              ) : (
                <div className="mt-1 text-[var(--muted)]">—</div>
              )}
            </button>
          );
        })}
      </div>

      <p className="mb-4 text-sm text-[var(--muted)]">
        Planning {dateLabel}
      </p>

      {syncNotice ? (
        <div
          role="status"
          className="mb-6 flex flex-col gap-2 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm text-rose-900">{syncNotice}</p>
          <button
            type="button"
            onClick={clearSyncNotice}
            className="shrink-0 rounded-md border border-rose-200 bg-white px-3 py-1.5 text-sm"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {message ? (
        <p className="mb-4 text-sm text-[var(--accent)]">{message}</p>
      ) : null}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Legs" value={String(activeLegs.length)} />
        <Stat label="Plan span" value={validation.spanLabel || "—"} />
        <Stat
          label="Status"
          value={validation.ok ? "Valid" : "Needs fix"}
          warn={!validation.ok}
        />
      </div>

      {validation.errors.length > 0 ? (
        <ul className="mb-4 list-disc space-y-1 pl-5 text-sm text-rose-800">
          {validation.errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      ) : null}
      {validation.warnings.length > 0 ? (
        <ul className="mb-4 list-disc space-y-1 pl-5 text-sm text-amber-900">
          {validation.warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      ) : null}

      <div className="mb-8 h-[300px] overflow-hidden rounded-md border border-[var(--line)] bg-white sm:h-[400px]">
        {activeLegs.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-sm text-[var(--muted)]">
            <p>No rides in this plan yet.</p>
            <Link href="/driver/marketplace" className="text-[var(--accent)] hover:underline">
              Browse the marketplace
            </Link>
          </div>
        ) : (
          <TripPlannerMap
            pickups={mapData.pickups}
            dropoffs={mapData.dropoffs}
            path={mapData.path}
          />
        )}
      </div>

      <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {activeLegs.map((leg, index) => {
          const split = applyDriverFundedDiscount(
            leg.ride.estimatedFareCents,
            leg.ride.platformFeeCents,
            leg.proposedDiscountCents,
          );
          const pickup = effectivePickupAt(leg);
          const deltaMins = Math.round(
            (pickup.getTime() - leg.ride.desiredPickupAt.getTime()) /
              (60 * 1000),
          );
          const inWindow = isTimeWithinFlexibleWindow(
            leg.ride.desiredPickupAt,
            pickup,
            leg.ride.flexibleWindowMins,
          );
          const gap = validation.gaps.find((g) => g.toLegId === leg.id);
          const isEditing = editingId === leg.id;

          return (
            <li key={leg.id} className="py-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex size-7 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-medium text-white">
                      {index + 1}
                    </span>
                    <p className="font-medium">
                      {leg.ride.pickupAreaLabel} → {leg.ride.destinationAreaLabel}
                    </p>
                    <StatusPill
                      tone={
                        leg.status === "OFFER_SENT"
                          ? "warn"
                          : leg.status === "READY"
                            ? "good"
                            : "neutral"
                      }
                    >
                      {leg.status.replace("_", " ")}
                    </StatusPill>
                    {!inWindow && deltaMins !== 0 ? (
                      <StatusPill tone="warn">Outside flexible window</StatusPill>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm text-[var(--muted)]">
                    Pickup {pickup.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                    {deltaMins !== 0 ? ` (${formatTimeDelta(deltaMins)})` : ""}
                    {" · "}
                    ~{leg.ride.estimatedDurationMins} min trip ·{" "}
                    {leg.ride.passengerCount} pax · Rider ★{" "}
                    {leg.ride.riderRatingAvg.toFixed(1)}
                  </p>
                  {gap ? (
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      From previous: {gap.deadheadMiles.toFixed(1)} mi deadhead ·{" "}
                      {gap.reachable
                        ? `${Math.round(gap.idleMins)} min buffer`
                        : `${Math.abs(Math.round(gap.idleMins))} min short`}
                    </p>
                  ) : null}
                  <p className="mt-2 text-sm">
                    List {formatCents(leg.ride.estimatedFareCents)}
                    {leg.proposedDiscountCents > 0 ? (
                      <>
                        {" "}
                        → rider pays{" "}
                        <span className="font-medium text-[var(--accent)]">
                          {formatCents(split.riderPaysCents)}
                        </span>
                        {" "}
                        (you keep {formatCents(split.driverPayoutCents)}; fee{" "}
                        {formatCents(split.platformFeeCents)} unchanged)
                      </>
                    ) : (
                      <> · your payout {formatCents(leg.ride.driverPayoutCents)}</>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => moveLeg(leg.id, "up")}
                    className="rounded-md border border-[var(--line)] px-2 py-1.5 text-xs"
                    disabled={index === 0}
                  >
                    Up
                  </button>
                  <button
                    type="button"
                    onClick={() => moveLeg(leg.id, "down")}
                    className="rounded-md border border-[var(--line)] px-2 py-1.5 text-xs"
                    disabled={index === activeLegs.length - 1}
                  >
                    Down
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingId(isEditing ? null : leg.id)
                    }
                    className="rounded-md border border-[var(--line)] px-2 py-1.5 text-xs"
                  >
                    Adjust
                  </button>
                  {index > 0 ? (
                    <button
                      type="button"
                      onClick={() => applySuggestedTime(leg.id)}
                      className="rounded-md border border-[var(--line)] px-2 py-1.5 text-xs"
                    >
                      Suggest time
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => onSendOffer(leg.id)}
                    className="rounded-md bg-[var(--accent)] px-2 py-1.5 text-xs font-medium text-white"
                  >
                    Send offer
                  </button>
                  <button
                    type="button"
                    onClick={() => simulateRideTaken(leg.ridePostId)}
                    className="rounded-md border border-amber-300 bg-amber-50 px-2 py-1.5 text-xs text-amber-950"
                    title="Demo: another driver accepts this ride"
                  >
                    Simulate taken
                  </button>
                  <button
                    type="button"
                    onClick={() => removeLeg(leg.id)}
                    className="rounded-md border border-rose-200 px-2 py-1.5 text-xs text-rose-800"
                  >
                    Remove
                  </button>
                </div>
              </div>

              {isEditing ? (
                <div className="mt-4 grid max-w-xl gap-3 rounded-md border border-[var(--line)] bg-white/80 p-4 sm:grid-cols-2">
                  <label className="grid gap-1 text-sm sm:col-span-2">
                    <span className="text-[var(--muted)]">
                      Proposed pickup (leave early/late)
                    </span>
                    <input
                      type="datetime-local"
                      value={toLocalInputValue(pickup)}
                      onChange={(e) => {
                        const v = e.target.value;
                        updateLegProposal(leg.id, {
                          proposedPickupAt: v ? new Date(v) : null,
                        });
                      }}
                      className="rounded-md border border-[var(--line)] px-2 py-2"
                    />
                    <span className="text-xs text-[var(--muted)]">
                      Rider window ±{leg.ride.flexibleWindowMins} min from{" "}
                      {leg.ride.desiredPickupAt.toLocaleTimeString([], {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </span>
                  </label>
                  <label className="grid gap-1 text-sm sm:col-span-2">
                    <span className="text-[var(--muted)]">
                      Discount from your payout (max{" "}
                      {formatCents(split.maxDiscountCents)})
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={split.maxDiscountCents}
                      step={50}
                      value={leg.proposedDiscountCents}
                      onChange={(e) =>
                        updateLegProposal(leg.id, {
                          proposedDiscountCents: Number(e.target.value),
                        })
                      }
                    />
                    <span className="text-sm font-medium">
                      {formatCents(leg.proposedDiscountCents)} off for rider
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      updateLegProposal(leg.id, {
                        proposedPickupAt: null,
                        proposedDiscountCents: 0,
                      })
                    }
                    className="text-left text-xs text-[var(--muted)] hover:text-[var(--ink)]"
                  >
                    Reset adjustments
                  </button>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      {activeLegs.length === 0 ? (
        <p className="mt-8 text-center text-sm text-[var(--muted)]">
          Tip: on the marketplace, use <strong>Add to planner</strong> on open
          rides for {dateLabel.split(",")[0]}.
        </p>
      ) : null}
    </PageShell>
  );
}

function Stat({
  label,
  value,
  warn,
}: {
  label: string;
  value: string;
  warn?: boolean;
}) {
  return (
    <div className="border-t border-[var(--line)] pt-3">
      <p className="text-sm text-[var(--muted)]">{label}</p>
      <p
        className={`mt-1 font-[family-name:var(--font-display)] text-2xl ${
          warn ? "text-rose-800" : ""
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function toLocalInputValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

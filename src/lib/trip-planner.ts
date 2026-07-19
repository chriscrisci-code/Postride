/**
 * Trip Planner — same-day driver itinerary.
 *
 * Rules:
 * - Same calendar day only; first pickup → last dropoff ≤ 8 hours
 * - Multiple drivers may plan the same OPEN ride
 * - When another driver accepts it, the leg becomes UNAVAILABLE and is removed
 * - No soft-hold on adjustment offers; accept re-checks OPEN
 * - Discounts come only from driver payout; platform fee unchanged
 * - Declined offers leave the marketplace listing unchanged
 */

import { distanceMiles, type LatLng } from "@/lib/marketplace";

export const MAX_PLAN_DURATION_MS = 8 * 60 * 60 * 1000;

export type PlannerRideSnapshot = {
  id: string;
  status: "OPEN" | "RESERVED" | "ACCEPTED" | "CANCELLED" | "EXPIRED" | string;
  pickupAreaLabel: string;
  destinationAreaLabel: string;
  desiredPickupAt: Date;
  flexibleWindowMins: number;
  passengerCount: number;
  estimatedDistanceMiles: number;
  estimatedDurationMins: number;
  estimatedFareCents: number;
  platformFeeCents: number;
  driverPayoutCents: number;
  pickupLat: number;
  pickupLng: number;
  destinationLat: number;
  destinationLng: number;
  riderRatingAvg: number;
  riderCompletedRides: number;
};

export type PlannerLeg = {
  id: string;
  ridePostId: string;
  sequence: number;
  status: "PLANNED" | "OFFER_SENT" | "READY" | "ACCEPTED" | "UNAVAILABLE" | "REMOVED";
  proposedPickupAt: Date | null;
  proposedDiscountCents: number;
  ride: PlannerRideSnapshot;
};

export type AdjustmentOffer = {
  id: string;
  ridePostId: string;
  legId: string;
  driverLabel: string; // anonymous until mutual favorite
  proposedTimeDeltaMins: number;
  proposedPickupAt: Date;
  discountCents: number;
  listFareCents: number;
  platformFeeCents: number;
  driverPayoutAfterDiscountCents: number;
  status: "PENDING" | "ACCEPTED" | "DECLINED" | "EXPIRED" | "CANCELLED";
  expiresAt: Date;
  pickupAreaLabel: string;
  destinationAreaLabel: string;
};

export type ChainGap = {
  fromLegId: string;
  toLegId: string;
  deadheadMiles: number;
  deadheadMins: number;
  idleMins: number;
  reachable: boolean;
};

export type PlanValidation = {
  ok: boolean;
  errors: string[];
  warnings: string[];
  spanMs: number;
  spanLabel: string;
  gaps: ChainGap[];
};

function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function isSameLocalDay(a: Date, b: Date): boolean {
  return startOfLocalDay(a).getTime() === startOfLocalDay(b).getTime();
}

export function effectivePickupAt(leg: PlannerLeg): Date {
  return leg.proposedPickupAt ?? leg.ride.desiredPickupAt;
}

export function estimatedDropoffAt(leg: PlannerLeg): Date {
  const pickup = effectivePickupAt(leg);
  return new Date(
    pickup.getTime() + leg.ride.estimatedDurationMins * 60 * 1000,
  );
}

/** Rough urban deadhead: ~2.5 min/mile + 3 min buffer */
export function estimateDeadheadMins(miles: number): number {
  return Math.round(miles * 2.5 + 3);
}

export function computeChainGaps(legs: PlannerLeg[]): ChainGap[] {
  const ordered = [...legs]
    .filter((l) => l.status !== "REMOVED" && l.status !== "UNAVAILABLE")
    .sort((a, b) => a.sequence - b.sequence);

  const gaps: ChainGap[] = [];
  for (let i = 0; i < ordered.length - 1; i++) {
    const from = ordered[i];
    const to = ordered[i + 1];
    const fromDrop = estimatedDropoffAt(from);
    const toPickup = effectivePickupAt(to);
    const deadheadMiles = distanceMiles(
      from.ride.destinationLat,
      from.ride.destinationLng,
      to.ride.pickupLat,
      to.ride.pickupLng,
    );
    const deadheadMins = estimateDeadheadMins(deadheadMiles);
    const arriveAtNext = new Date(fromDrop.getTime() + deadheadMins * 60 * 1000);
    const idleMins = (toPickup.getTime() - arriveAtNext.getTime()) / (60 * 1000);
    gaps.push({
      fromLegId: from.id,
      toLegId: to.id,
      deadheadMiles,
      deadheadMins,
      idleMins,
      reachable: idleMins >= -5, // 5 min grace
    });
  }
  return gaps;
}

export function validatePlan(legs: PlannerLeg[], planDate: Date): PlanValidation {
  const active = [...legs]
    .filter((l) => l.status !== "REMOVED" && l.status !== "UNAVAILABLE")
    .sort((a, b) => a.sequence - b.sequence);

  const errors: string[] = [];
  const warnings: string[] = [];

  if (active.length === 0) {
    return {
      ok: true,
      errors: [],
      warnings: [],
      spanMs: 0,
      spanLabel: "0h",
      gaps: [],
    };
  }

  for (const leg of active) {
    if (!isSameLocalDay(effectivePickupAt(leg), planDate)) {
      errors.push(
        `${leg.ride.pickupAreaLabel} → ${leg.ride.destinationAreaLabel} is not on this plan’s day.`,
      );
    }
    if (leg.ride.status !== "OPEN") {
      errors.push(
        `${leg.ride.pickupAreaLabel} → ${leg.ride.destinationAreaLabel} is no longer open.`,
      );
    }
  }

  const firstPickup = effectivePickupAt(active[0]);
  const lastDrop = estimatedDropoffAt(active[active.length - 1]);
  const spanMs = lastDrop.getTime() - firstPickup.getTime();
  if (spanMs > MAX_PLAN_DURATION_MS) {
    const hours = (spanMs / (1000 * 60 * 60)).toFixed(1);
    errors.push(`Plan spans ${hours}h — max is 8 hours.`);
  }

  const gaps = computeChainGaps(active);
  for (const gap of gaps) {
    if (!gap.reachable) {
      const short = Math.abs(Math.round(gap.idleMins));
      warnings.push(
        `Tight connection: need ~${short} more minutes between legs (or ask rider to shift).`,
      );
    } else if (gap.idleMins > 90) {
      warnings.push(
        `${Math.round(gap.idleMins)} min idle between legs — consider filling the gap.`,
      );
    }
  }

  const hours = Math.floor(spanMs / (1000 * 60 * 60));
  const mins = Math.round((spanMs % (1000 * 60 * 60)) / (1000 * 60));

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    spanMs,
    spanLabel: `${hours}h ${mins}m`,
    gaps,
  };
}

export function canAddRideToPlan(
  existing: PlannerLeg[],
  ride: PlannerRideSnapshot,
  planDate: Date,
): { ok: true } | { ok: false; reason: string } {
  if (ride.status !== "OPEN") {
    return { ok: false, reason: "Ride is not open on the marketplace." };
  }
  if (!isSameLocalDay(ride.desiredPickupAt, planDate)) {
    return { ok: false, reason: "Plans are same-day only." };
  }
  if (existing.some((l) => l.ridePostId === ride.id && l.status !== "REMOVED")) {
    return { ok: false, reason: "Already in your planner." };
  }

  const trial: PlannerLeg = {
    id: "trial",
    ridePostId: ride.id,
    sequence: existing.length,
    status: "PLANNED",
    proposedPickupAt: null,
    proposedDiscountCents: 0,
    ride,
  };
  const next = [
    ...existing.filter((l) => l.status !== "REMOVED" && l.status !== "UNAVAILABLE"),
    trial,
  ].sort(
    (a, b) =>
      effectivePickupAt(a).getTime() - effectivePickupAt(b).getTime(),
  );
  const reseq = next.map((l, i) => ({ ...l, sequence: i }));
  const v = validatePlan(reseq, planDate);
  if (!v.ok) {
    return { ok: false, reason: v.errors[0] ?? "Cannot add to plan." };
  }
  return { ok: true };
}

/**
 * Discount funded from driver payout only.
 * platform fee unchanged; rider pays list − discount.
 */
export function applyDriverFundedDiscount(
  listFareCents: number,
  platformFeeCents: number,
  discountCents: number,
): {
  riderPaysCents: number;
  platformFeeCents: number;
  driverPayoutCents: number;
  maxDiscountCents: number;
} {
  const driverPayoutBefore = listFareCents - platformFeeCents;
  const maxDiscountCents = Math.max(0, driverPayoutBefore);
  const clamped = Math.min(Math.max(0, discountCents), maxDiscountCents);
  return {
    riderPaysCents: listFareCents - clamped,
    platformFeeCents,
    driverPayoutCents: driverPayoutBefore - clamped,
    maxDiscountCents,
  };
}

export function suggestTimeDeltaMins(
  leg: PlannerLeg,
  prevDropoff: Date | null,
  deadheadMins: number,
): number | null {
  if (!prevDropoff) return null;
  const needPickup = new Date(prevDropoff.getTime() + deadheadMins * 60 * 1000);
  const desired = leg.ride.desiredPickupAt;
  const deltaMins = Math.round(
    (needPickup.getTime() - desired.getTime()) / (60 * 1000),
  );
  const window = leg.ride.flexibleWindowMins;
  if (Math.abs(deltaMins) <= window) {
    // Within window — still may want a small ask
    if (Math.abs(deltaMins) < 5) return null;
    return deltaMins;
  }
  return deltaMins; // outside window — rider must agree to leave early/late
}

export function isTimeWithinFlexibleWindow(
  desiredPickupAt: Date,
  proposedPickupAt: Date,
  flexibleWindowMins: number,
): boolean {
  const delta =
    Math.abs(proposedPickupAt.getTime() - desiredPickupAt.getTime()) /
    (60 * 1000);
  return delta <= flexibleWindowMins;
}

/** Sync: legs whose rides are no longer OPEN become UNAVAILABLE. */
export function syncLegsWithMarketplace(
  legs: PlannerLeg[],
  rideStatusById: Record<string, string>,
): { legs: PlannerLeg[]; removed: PlannerLeg[] } {
  const removed: PlannerLeg[] = [];
  const next = legs.map((leg) => {
    if (leg.status === "REMOVED" || leg.status === "UNAVAILABLE") return leg;
    if (leg.status === "ACCEPTED") return leg;
    const status = rideStatusById[leg.ridePostId] ?? leg.ride.status;
    if (status !== "OPEN") {
      const updated: PlannerLeg = {
        ...leg,
        status: "UNAVAILABLE",
        ride: { ...leg.ride, status },
      };
      removed.push(updated);
      return updated;
    }
    return { ...leg, ride: { ...leg.ride, status: "OPEN" } };
  });
  return { legs: next, removed };
}

export function legMapPoints(legs: PlannerLeg[]): {
  pickups: (LatLng & { label: string; sequence: number; id: string })[];
  dropoffs: (LatLng & { label: string; sequence: number; id: string })[];
  path: LatLng[];
} {
  const ordered = [...legs]
    .filter((l) => l.status !== "REMOVED" && l.status !== "UNAVAILABLE")
    .sort((a, b) => a.sequence - b.sequence);

  const pickups = ordered.map((l) => ({
    id: l.id,
    lat: l.ride.pickupLat,
    lng: l.ride.pickupLng,
    label: l.ride.pickupAreaLabel,
    sequence: l.sequence + 1,
  }));
  const dropoffs = ordered.map((l) => ({
    id: l.id,
    lat: l.ride.destinationLat,
    lng: l.ride.destinationLng,
    label: l.ride.destinationAreaLabel,
    sequence: l.sequence + 1,
  }));
  const path: LatLng[] = [];
  for (const l of ordered) {
    path.push({ lat: l.ride.pickupLat, lng: l.ride.pickupLng });
    path.push({ lat: l.ride.destinationLat, lng: l.ride.destinationLng });
  }
  return { pickups, dropoffs, path };
}

export function formatTimeDelta(mins: number): string {
  if (mins === 0) return "on time";
  const abs = Math.abs(mins);
  const label = abs === 1 ? "1 min" : `${abs} min`;
  return mins < 0 ? `${label} earlier` : `${label} later`;
}

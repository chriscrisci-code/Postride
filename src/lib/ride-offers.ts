/**
 * Driver ride offers — supply-side marketplace (vans, airport corridors).
 *
 * Riders claim seats and choose:
 *   MEET_AT_DEPARTURE — go to the posted start
 *   PERSONAL_PICKUP — driver adds a stop (offer trip planner sequences these)
 *
 * Seat fare is objective: trip fare ÷ seats (with floor). Personal pickup
 * adds an objective surcharge from detour distance/time.
 */

import { calculateFare, type FareBreakdown } from "@/lib/fare";
import { distanceMiles, type LatLng } from "@/lib/marketplace";

export type JoinMode = "MEET_AT_DEPARTURE" | "PERSONAL_PICKUP";

export type RideOfferStatus =
  | "OPEN"
  | "CONFIRMED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "EXPIRED";

export type SeatClaimStatus =
  | "PENDING"
  | "CONFIRMED"
  | "CANCELLED"
  | "NO_SHOW"
  | "COMPLETED";

export type RideOfferRecord = {
  id: string;
  driverId: string;
  driverRatingAvg: number;
  driverCompletedRides: number;
  vehicleSummary: string;
  status: RideOfferStatus;
  departureLabel: string;
  departureAreaLabel: string;
  departureLat: number;
  departureLng: number;
  destinationLabel: string;
  destinationAreaLabel: string;
  destinationLat: number;
  destinationLng: number;
  departsAt: Date;
  flexibleWindowMins: number;
  seatCapacity: number;
  seatsRemaining: number;
  allowPersonalPickup: boolean;
  maxPickupDetourMins: number;
  minSeatsToConfirm: number | null;
  notes: string | null;
  corridorTag: string | null;
  estimatedDistanceMiles: number;
  estimatedDurationMins: number;
  tripFareCents: number;
  platformFeeCents: number;
  seatFareCents: number;
  personalPickupSurchargeCents: number;
  returnOfferId: string | null;
};

export type SeatClaimRecord = {
  id: string;
  offerId: string;
  riderId: string;
  seats: number;
  joinMode: JoinMode;
  status: SeatClaimStatus;
  meetLabel: string | null;
  pickupLabel: string | null;
  pickupLat: number | null;
  pickupLng: number | null;
  stopSequence: number | null;
  estimatedPickupAt: Date | null;
  fareCents: number;
  platformFeeCents: number;
  driverPayoutCents: number;
  pickupSurchargeCents: number;
  createdAt: Date;
};

/** Shared seat price from full trip fare. Locked at claim time in MVP. */
export function calculateSeatFare(
  tripFareCents: number,
  seatCapacity: number,
): { seatFareCents: number; platformFeePerSeatCents: number; driverPerSeatCents: number } {
  const seats = Math.max(1, seatCapacity);
  const seatFareCents = Math.max(400, Math.round(tripFareCents / seats));
  const platformFeePerSeatCents = Math.round(seatFareCents * 0.12);
  return {
    seatFareCents,
    platformFeePerSeatCents,
    driverPerSeatCents: seatFareCents - platformFeePerSeatCents,
  };
}

export function calculateCorridorTripFare(input: {
  distanceMiles: number;
  durationMinutes: number;
  fuelPricePerGallon?: number;
}): FareBreakdown {
  return calculateFare({
    distanceMiles: input.distanceMiles,
    durationMinutes: input.durationMinutes,
    fuelPricePerGallon: input.fuelPricePerGallon ?? 3.65,
    passengerCount: 1,
  });
}

/** Objective surcharge for door pickup vs meeting at departure. */
export function calculatePersonalPickupSurcharge(input: {
  departure: LatLng;
  riderPickup: LatLng;
  fuelPricePerGallon?: number;
}): { surchargeCents: number; detourMiles: number; detourMins: number } {
  const detourMiles = distanceMiles(
    input.departure.lat,
    input.departure.lng,
    input.riderPickup.lat,
    input.riderPickup.lng,
  );
  const detourMins = Math.round(detourMiles * 2.5 + 3);
  const partial = calculateFare({
    distanceMiles: detourMiles,
    durationMinutes: detourMins,
    fuelPricePerGallon: input.fuelPricePerGallon ?? 3.65,
  });
  // Rider pays a portion of detour cost (not full private fare)
  const surchargeCents = Math.max(200, Math.round(partial.totalCents * 0.45));
  return { surchargeCents, detourMiles, detourMins };
}

export function claimCost(
  offer: RideOfferRecord,
  joinMode: JoinMode,
  seats: number,
  riderPickup?: LatLng,
): {
  fareCents: number;
  platformFeeCents: number;
  driverPayoutCents: number;
  pickupSurchargeCents: number;
  detourMins: number;
} {
  const n = Math.max(1, seats);
  let pickupSurchargeCents = 0;
  let detourMins = 0;

  if (joinMode === "PERSONAL_PICKUP" && riderPickup) {
    const s = calculatePersonalPickupSurcharge({
      departure: {
        lat: offer.departureLat,
        lng: offer.departureLng,
      },
      riderPickup,
    });
    pickupSurchargeCents = s.surchargeCents * n;
    detourMins = s.detourMins;
  }

  const seatTotal = offer.seatFareCents * n;
  const platformFeeCents = Math.round(seatTotal * 0.12);
  const fareCents = seatTotal + pickupSurchargeCents;
  const driverPayoutCents = fareCents - platformFeeCents;

  return {
    fareCents,
    platformFeeCents,
    driverPayoutCents,
    pickupSurchargeCents,
    detourMins,
  };
}

export function canClaimSeats(
  offer: RideOfferRecord,
  seats: number,
): { ok: true } | { ok: false; reason: string } {
  if (offer.status !== "OPEN") {
    return { ok: false, reason: "This trip is no longer open." };
  }
  if (seats < 1) {
    return { ok: false, reason: "Claim at least one seat." };
  }
  if (seats > offer.seatsRemaining) {
    return {
      ok: false,
      reason: `Only ${offer.seatsRemaining} seat${offer.seatsRemaining === 1 ? "" : "s"} left.`,
    };
  }
  return { ok: true };
}

export function canRequestPersonalPickup(
  offer: RideOfferRecord,
  existingPersonalClaims: SeatClaimRecord[],
  newDetourMins: number,
): { ok: true } | { ok: false; reason: string } {
  if (!offer.allowPersonalPickup) {
    return {
      ok: false,
      reason: "This trip is meet-at-departure only.",
    };
  }
  const used = existingPersonalClaims
    .filter((c) => c.status === "PENDING" || c.status === "CONFIRMED")
    .reduce((sum, c) => {
      // approximate: use stored surcharge path — for demo use stop count * 8 min
      return sum + 8;
    }, 0);
  if (used + newDetourMins > offer.maxPickupDetourMins) {
    return {
      ok: false,
      reason: `Personal pickups would exceed the ${offer.maxPickupDetourMins} min detour budget.`,
    };
  }
  return { ok: true };
}

export type PickupStop = {
  claimId: string;
  sequence: number;
  label: string;
  lat: number;
  lng: number;
  estimatedPickupAt: Date;
  seats: number;
};

/**
 * Sequence personal pickups along the way to destination.
 * Simple heuristic: sort by distance from departure (nearest first).
 */
export function sequencePersonalPickups(
  offer: RideOfferRecord,
  claims: SeatClaimRecord[],
): PickupStop[] {
  const personal = claims.filter(
    (c) =>
      c.joinMode === "PERSONAL_PICKUP" &&
      (c.status === "PENDING" || c.status === "CONFIRMED") &&
      c.pickupLat != null &&
      c.pickupLng != null,
  );

  const sorted = [...personal].sort((a, b) => {
    const da = distanceMiles(
      offer.departureLat,
      offer.departureLng,
      a.pickupLat!,
      a.pickupLng!,
    );
    const db = distanceMiles(
      offer.departureLat,
      offer.departureLng,
      b.pickupLat!,
      b.pickupLng!,
    );
    return da - db;
  });

  let cursor = new Date(offer.departsAt.getTime() - 5 * 60 * 1000);
  let prev: LatLng = {
    lat: offer.departureLat,
    lng: offer.departureLng,
  };

  // Start from departure a bit early to collect pickups before corridor depart time
  const stops: PickupStop[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const c = sorted[i];
    const miles = distanceMiles(prev.lat, prev.lng, c.pickupLat!, c.pickupLng!);
    const mins = Math.round(miles * 2.5 + 3);
    cursor = new Date(cursor.getTime() + mins * 60 * 1000);
    stops.push({
      claimId: c.id,
      sequence: i + 1,
      label: c.pickupLabel ?? "Pickup",
      lat: c.pickupLat!,
      lng: c.pickupLng!,
      estimatedPickupAt: cursor,
      seats: c.seats,
    });
    prev = { lat: c.pickupLat!, lng: c.pickupLng! };
  }

  return stops;
}

export function meetsMinSeats(offer: RideOfferRecord): boolean {
  if (offer.minSeatsToConfirm == null) return true;
  const filled = offer.seatCapacity - offer.seatsRemaining;
  return filled >= offer.minSeatsToConfirm;
}

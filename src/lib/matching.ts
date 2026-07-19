/**
 * Background matching — suggestions only, never dispatch.
 *
 * Flow:
 * 1. Rider posts request → find open driver offers (same destination/time)
 * 2. Propose to driver first (preferred drivers notified first)
 * 3. If driver accepts → invite rider
 * 4. If rider accepts → shared seat path
 */

import { distanceMiles } from "@/lib/marketplace";
import type { RideOfferRecord } from "@/lib/ride-offers";
import { isPreferredPair, type FavoriteEdge } from "@/lib/preferred";

export type MatchProposalStatus =
  | "PENDING_DRIVER"
  | "DECLINED_BY_DRIVER"
  | "PENDING_RIDER"
  | "DECLINED_BY_RIDER"
  | "ACCEPTED"
  | "EXPIRED"
  | "CANCELLED";

export type RideRequestSnapshot = {
  id: string;
  riderId: string;
  pickupAreaLabel: string;
  destinationAreaLabel: string;
  pickupLat: number;
  pickupLng: number;
  destinationLat: number;
  destinationLng: number;
  desiredPickupAt: Date;
  flexibleWindowMins: number;
  passengerCount: number;
  corridorHint?: string | null;
};

export type MatchProposal = {
  id: string;
  rideRequestId: string;
  rideOfferId: string;
  riderId: string;
  driverId: string;
  status: MatchProposalStatus;
  reason: string;
  isPreferred: boolean;
  scoreHint: string;
  expiresAt: Date;
  createdAt: Date;
  requestSummary: string;
  offerSummary: string;
};

const DEST_MILES_MAX = 8;
const DEFAULT_MATCH_TTL_MS = 2 * 60 * 60 * 1000;

export function timeWindowsOverlap(
  requestAt: Date,
  requestFlexMins: number,
  offerAt: Date,
  offerFlexMins: number,
): boolean {
  const r0 = requestAt.getTime() - requestFlexMins * 60 * 1000;
  const r1 = requestAt.getTime() + requestFlexMins * 60 * 1000;
  const o0 = offerAt.getTime() - offerFlexMins * 60 * 1000;
  const o1 = offerAt.getTime() + offerFlexMins * 60 * 1000;
  return r0 <= o1 && o0 <= r1;
}

export function scoreOfferAgainstRequest(
  request: RideRequestSnapshot,
  offer: RideOfferRecord,
): { ok: true; reason: string; scoreHint: string } | { ok: false } {
  if (offer.status !== "OPEN" || offer.seatsRemaining < request.passengerCount) {
    return { ok: false };
  }

  const destMiles = distanceMiles(
    request.destinationLat,
    request.destinationLng,
    offer.destinationLat,
    offer.destinationLng,
  );
  if (destMiles > DEST_MILES_MAX) {
    // Airport corridor tag override
    const airportish =
      (request.corridorHint === "airport" ||
        /airport/i.test(request.destinationAreaLabel)) &&
      offer.corridorTag === "airport";
    if (!airportish) return { ok: false };
  }

  if (
    !timeWindowsOverlap(
      request.desiredPickupAt,
      request.flexibleWindowMins,
      offer.departsAt,
      offer.flexibleWindowMins,
    )
  ) {
    return { ok: false };
  }

  const minsApart = Math.round(
    Math.abs(request.desiredPickupAt.getTime() - offer.departsAt.getTime()) /
      (60 * 1000),
  );

  const corridor =
    offer.corridorTag === "airport" ? "Airport corridor" : "Same destination area";

  return {
    ok: true,
    reason: `${corridor} · ~${minsApart} min apart · ${offer.seatsRemaining} seats left`,
    scoreHint: `${corridor} · ${minsApart}m`,
  };
}

export function findMatchingOffers(
  request: RideRequestSnapshot,
  offers: RideOfferRecord[],
  favorites: FavoriteEdge[],
): Omit<
  MatchProposal,
  "id" | "status" | "expiresAt" | "createdAt" | "requestSummary" | "offerSummary"
>[] {
  const hits: Omit<
    MatchProposal,
    "id" | "status" | "expiresAt" | "createdAt" | "requestSummary" | "offerSummary"
  >[] = [];

  for (const offer of offers) {
    const scored = scoreOfferAgainstRequest(request, offer);
    if (!scored.ok) continue;
    hits.push({
      rideRequestId: request.id,
      rideOfferId: offer.id,
      riderId: request.riderId,
      driverId: offer.driverId,
      reason: scored.reason,
      isPreferred: isPreferredPair(favorites, request.riderId, offer.driverId),
      scoreHint: scored.scoreHint,
    });
  }

  hits.sort((a, b) => {
    if (a.isPreferred !== b.isPreferred) return a.isPreferred ? -1 : 1;
    return 0;
  });

  return hits;
}

export function buildMatchProposals(
  request: RideRequestSnapshot,
  offers: RideOfferRecord[],
  favorites: FavoriteEdge[],
  ttlMs = DEFAULT_MATCH_TTL_MS,
): MatchProposal[] {
  const now = new Date();
  return findMatchingOffers(request, offers, favorites).map((hit, i) => ({
    ...hit,
    id: `match_${request.id}_${hit.rideOfferId}_${i}`,
    status: "PENDING_DRIVER" as const,
    expiresAt: new Date(now.getTime() + ttlMs),
    createdAt: now,
    requestSummary: `${request.pickupAreaLabel} → ${request.destinationAreaLabel}`,
    offerSummary: `${offers.find((o) => o.id === hit.rideOfferId)?.departureAreaLabel} → ${offers.find((o) => o.id === hit.rideOfferId)?.destinationAreaLabel}`,
  }));
}

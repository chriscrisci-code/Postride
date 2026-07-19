"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { DEMO_RIDE_OFFERS, DEMO_SEAT_CLAIMS } from "@/lib/demo-offers";
import { DEMO_DRIVER_ID } from "@/lib/demo-driver";
import {
  calculateSeatFare,
  canClaimSeats,
  canRequestPersonalPickup,
  claimCost,
  sequencePersonalPickups,
  type JoinMode,
  type RideOfferRecord,
  type SeatClaimRecord,
} from "@/lib/ride-offers";
import type { LatLng } from "@/lib/marketplace";

type OfferStoreValue = {
  offers: RideOfferRecord[];
  claims: SeatClaimRecord[];
  getOffer: (id: string) => RideOfferRecord | undefined;
  getClaimsForOffer: (offerId: string) => SeatClaimRecord[];
  createOffer: (
    input: Omit<
      RideOfferRecord,
      | "id"
      | "status"
      | "seatsRemaining"
      | "seatFareCents"
      | "platformFeeCents"
      | "driverId"
      | "driverRatingAvg"
      | "driverCompletedRides"
      | "returnOfferId"
    > & { tripFareCents: number },
  ) => RideOfferRecord;
  claimSeat: (input: {
    offerId: string;
    seats: number;
    joinMode: JoinMode;
    pickupLabel?: string;
    pickup?: LatLng;
  }) => { ok: true; claim: SeatClaimRecord } | { ok: false; reason: string };
  cancelClaim: (claimId: string) => void;
  linkReturnOffer: (outboundId: string, returnId: string) => void;
  resequenceOffer: (offerId: string) => void;
};

const OfferContext = createContext<OfferStoreValue | null>(null);

const DEMO_RIDER_ID = "rider_demo";

export function OfferProvider({ children }: { children: ReactNode }) {
  const [offers, setOffers] = useState<RideOfferRecord[]>(DEMO_RIDE_OFFERS);
  const [claims, setClaims] = useState<SeatClaimRecord[]>(DEMO_SEAT_CLAIMS);

  const getOffer = useCallback(
    (id: string) => offers.find((o) => o.id === id),
    [offers],
  );

  const getClaimsForOffer = useCallback(
    (offerId: string) => claims.filter((c) => c.offerId === offerId),
    [claims],
  );

  const resequenceOffer = useCallback((offerId: string) => {
    setClaims((prev) => {
      const offer = offers.find((o) => o.id === offerId);
      if (!offer) return prev;
      const forOffer = prev.filter((c) => c.offerId === offerId);
      const stops = sequencePersonalPickups(offer, forOffer);
      const byId = Object.fromEntries(stops.map((s) => [s.claimId, s]));
      return prev.map((c) => {
        const stop = byId[c.id];
        if (!stop) return c;
        return {
          ...c,
          stopSequence: stop.sequence,
          estimatedPickupAt: stop.estimatedPickupAt,
        };
      });
    });
  }, [offers]);

  const createOffer: OfferStoreValue["createOffer"] = useCallback((input) => {
    const split = calculateSeatFare(input.tripFareCents, input.seatCapacity);
    const offer: RideOfferRecord = {
      ...input,
      id: `offer_${Date.now()}`,
      driverId: DEMO_DRIVER_ID,
      driverRatingAvg: 4.9,
      driverCompletedRides: 142,
      status: "OPEN",
      seatsRemaining: input.seatCapacity,
      seatFareCents: split.seatFareCents,
      platformFeeCents: split.platformFeePerSeatCents * input.seatCapacity,
      returnOfferId: null,
    };
    setOffers((prev) => [offer, ...prev]);
    return offer;
  }, []);

  const claimSeat: OfferStoreValue["claimSeat"] = useCallback(
    ({ offerId, seats, joinMode, pickupLabel, pickup }) => {
      const offer = offers.find((o) => o.id === offerId);
      if (!offer) return { ok: false as const, reason: "Trip not found." };

      const seatCheck = canClaimSeats(offer, seats);
      if (!seatCheck.ok) return seatCheck;

      if (joinMode === "PERSONAL_PICKUP") {
        if (!pickup || !pickupLabel) {
          return {
            ok: false as const,
            reason: "Add a pickup address for door pickup.",
          };
        }
        const costPreview = claimCost(offer, joinMode, seats, pickup);
        const existing = claims.filter((c) => c.offerId === offerId);
        const pickupCheck = canRequestPersonalPickup(
          offer,
          existing,
          costPreview.detourMins,
        );
        if (!pickupCheck.ok) return pickupCheck;
      }

      const cost = claimCost(
        offer,
        joinMode,
        seats,
        joinMode === "PERSONAL_PICKUP" ? pickup : undefined,
      );

      const claim: SeatClaimRecord = {
        id: `claim_${Date.now()}`,
        offerId,
        riderId: DEMO_RIDER_ID,
        seats,
        joinMode,
        status: "CONFIRMED",
        meetLabel:
          joinMode === "MEET_AT_DEPARTURE" ? offer.departureLabel : null,
        pickupLabel: joinMode === "PERSONAL_PICKUP" ? pickupLabel ?? null : null,
        pickupLat: pickup?.lat ?? null,
        pickupLng: pickup?.lng ?? null,
        stopSequence: null,
        estimatedPickupAt: null,
        fareCents: cost.fareCents,
        platformFeeCents: cost.platformFeeCents,
        driverPayoutCents: cost.driverPayoutCents,
        pickupSurchargeCents: cost.pickupSurchargeCents,
        createdAt: new Date(),
      };

      setClaims((prev) => [...prev, claim]);
      setOffers((prev) =>
        prev.map((o) =>
          o.id === offerId
            ? { ...o, seatsRemaining: o.seatsRemaining - seats }
            : o,
        ),
      );

      // Resequence after state updates — schedule microtask
      queueMicrotask(() => resequenceOffer(offerId));

      return { ok: true as const, claim };
    },
    [offers, claims, resequenceOffer],
  );

  const cancelClaim = useCallback((claimId: string) => {
    setClaims((prev) => {
      const claim = prev.find((c) => c.id === claimId);
      if (!claim || claim.status === "CANCELLED") return prev;
      setOffers((offersPrev) =>
        offersPrev.map((o) =>
          o.id === claim.offerId
            ? { ...o, seatsRemaining: o.seatsRemaining + claim.seats }
            : o,
        ),
      );
      return prev.map((c) =>
        c.id === claimId ? { ...c, status: "CANCELLED" as const } : c,
      );
    });
  }, []);

  const linkReturnOffer = useCallback((outboundId: string, returnId: string) => {
    setOffers((prev) =>
      prev.map((o) => {
        if (o.id === outboundId) return { ...o, returnOfferId: returnId };
        return o;
      }),
    );
  }, []);

  const value = useMemo(
    () => ({
      offers,
      claims,
      getOffer,
      getClaimsForOffer,
      createOffer,
      claimSeat,
      cancelClaim,
      linkReturnOffer,
      resequenceOffer,
    }),
    [
      offers,
      claims,
      getOffer,
      getClaimsForOffer,
      createOffer,
      claimSeat,
      cancelClaim,
      linkReturnOffer,
      resequenceOffer,
    ],
  );

  return (
    <OfferContext.Provider value={value}>{children}</OfferContext.Provider>
  );
}

export function useOffers() {
  const ctx = useContext(OfferContext);
  if (!ctx) throw new Error("useOffers must be used within OfferProvider");
  return ctx;
}

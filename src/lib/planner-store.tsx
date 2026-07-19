"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { DEMO_MARKETPLACE_RIDES, DEMO_PLAN_DATE } from "@/lib/demo-data";
import {
  applyDriverFundedDiscount,
  canAddRideToPlan,
  syncLegsWithMarketplace,
  type AdjustmentOffer,
  type PlannerLeg,
  type PlannerRideSnapshot,
} from "@/lib/trip-planner";

type RideStatusMap = Record<string, string>;

type PlannerContextValue = {
  planDate: Date;
  legs: PlannerLeg[];
  offers: AdjustmentOffer[];
  rideStatuses: RideStatusMap;
  syncNotice: string | null;
  clearSyncNotice: () => void;
  addRide: (ride: PlannerRideSnapshot) => { ok: true } | { ok: false; reason: string };
  removeLeg: (legId: string) => void;
  moveLeg: (legId: string, direction: "up" | "down") => void;
  updateLegProposal: (
    legId: string,
    patch: { proposedPickupAt?: Date | null; proposedDiscountCents?: number },
  ) => void;
  sendOffer: (legId: string) => { ok: true } | { ok: false; reason: string };
  respondToOffer: (offerId: string, accept: boolean) => void;
  /** Demo: another driver takes the ride → remove from planner */
  simulateRideTaken: (ridePostId: string) => void;
  markRideOpen: (ridePostId: string) => void;
  getRideSnapshot: (id: string) => PlannerRideSnapshot | undefined;
};

const PlannerContext = createContext<PlannerContextValue | null>(null);

function toSnapshot(
  ride: (typeof DEMO_MARKETPLACE_RIDES)[number],
  status?: string,
): PlannerRideSnapshot {
  return {
    id: ride.id,
    status: status ?? ride.status,
    pickupAreaLabel: ride.pickupAreaLabel,
    destinationAreaLabel: ride.destinationAreaLabel,
    desiredPickupAt: ride.desiredPickupAt,
    flexibleWindowMins: ride.flexibleWindowMins,
    passengerCount: ride.passengerCount,
    estimatedDistanceMiles: ride.estimatedDistanceMiles,
    estimatedDurationMins: ride.estimatedDurationMins,
    estimatedFareCents: ride.estimatedFareCents,
    platformFeeCents: ride.platformFeeCents,
    driverPayoutCents: ride.driverPayoutCents,
    pickupLat: ride.pickupLat,
    pickupLng: ride.pickupLng,
    destinationLat: ride.destinationLat,
    destinationLng: ride.destinationLng,
    riderRatingAvg: ride.riderRatingAvg,
    riderCompletedRides: ride.riderCompletedRides,
  };
}

function resequence(legs: PlannerLeg[]): PlannerLeg[] {
  return [...legs]
    .sort(
      (a, b) =>
        (a.proposedPickupAt ?? a.ride.desiredPickupAt).getTime() -
        (b.proposedPickupAt ?? b.ride.desiredPickupAt).getTime(),
    )
    .map((l, i) => ({ ...l, sequence: i }));
}

export function PlannerProvider({ children }: { children: ReactNode }) {
  const [legs, setLegs] = useState<PlannerLeg[]>([]);
  const [offers, setOffers] = useState<AdjustmentOffer[]>([]);
  const [rideStatuses, setRideStatuses] = useState<RideStatusMap>(() =>
    Object.fromEntries(DEMO_MARKETPLACE_RIDES.map((r) => [r.id, r.status])),
  );
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const planDate = DEMO_PLAN_DATE;

  const syncFromStatuses = useCallback((statuses: RideStatusMap) => {
    setLegs((prev) => {
      const { legs: next, removed } = syncLegsWithMarketplace(prev, statuses);
      if (removed.length > 0) {
        const names = removed
          .map((l) => `${l.ride.pickupAreaLabel} → ${l.ride.destinationAreaLabel}`)
          .join(", ");
        setSyncNotice(
          `${names} ${removed.length === 1 ? "was" : "were"} taken by another driver and removed from your planner.`,
        );
        // Drop unavailable legs from active list after notice
        return next.filter((l) => l.status !== "UNAVAILABLE");
      }
      return next;
    });
  }, []);

  // Periodic / focus sync against marketplace status map
  useEffect(() => {
    const onFocus = () => syncFromStatuses(rideStatuses);
    window.addEventListener("focus", onFocus);
    const id = window.setInterval(() => syncFromStatuses(rideStatuses), 8000);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.clearInterval(id);
    };
  }, [rideStatuses, syncFromStatuses]);

  const getRideSnapshot = useCallback(
    (id: string) => {
      const ride = DEMO_MARKETPLACE_RIDES.find((r) => r.id === id);
      if (!ride) return undefined;
      return toSnapshot(ride, rideStatuses[id]);
    },
    [rideStatuses],
  );

  const addRide = useCallback(
    (ride: PlannerRideSnapshot) => {
      const live = { ...ride, status: rideStatuses[ride.id] ?? ride.status };
      const check = canAddRideToPlan(legs, live, planDate);
      if (!check.ok) return check;

      const leg: PlannerLeg = {
        id: `leg_${ride.id}_${Date.now()}`,
        ridePostId: ride.id,
        sequence: legs.length,
        status: "PLANNED",
        proposedPickupAt: null,
        proposedDiscountCents: 0,
        ride: live,
      };
      setLegs((prev) => resequence([...prev, leg]));
      return { ok: true as const };
    },
    [legs, planDate, rideStatuses],
  );

  const removeLeg = useCallback((legId: string) => {
    setLegs((prev) =>
      resequence(prev.filter((l) => l.id !== legId)),
    );
  }, []);

  const moveLeg = useCallback((legId: string, direction: "up" | "down") => {
    setLegs((prev) => {
      const ordered = [...prev].sort((a, b) => a.sequence - b.sequence);
      const idx = ordered.findIndex((l) => l.id === legId);
      if (idx < 0) return prev;
      const swapWith = direction === "up" ? idx - 1 : idx + 1;
      if (swapWith < 0 || swapWith >= ordered.length) return prev;
      const copy = [...ordered];
      [copy[idx], copy[swapWith]] = [copy[swapWith], copy[idx]];
      return copy.map((l, i) => ({ ...l, sequence: i }));
    });
  }, []);

  const updateLegProposal = useCallback(
    (
      legId: string,
      patch: { proposedPickupAt?: Date | null; proposedDiscountCents?: number },
    ) => {
      setLegs((prev) =>
        prev.map((l) => {
          if (l.id !== legId) return l;
          const max = applyDriverFundedDiscount(
            l.ride.estimatedFareCents,
            l.ride.platformFeeCents,
            patch.proposedDiscountCents ?? l.proposedDiscountCents,
          ).maxDiscountCents;
          const discount =
            patch.proposedDiscountCents !== undefined
              ? Math.min(Math.max(0, patch.proposedDiscountCents), max)
              : l.proposedDiscountCents;
          return {
            ...l,
            proposedPickupAt:
              patch.proposedPickupAt !== undefined
                ? patch.proposedPickupAt
                : l.proposedPickupAt,
            proposedDiscountCents: discount,
          };
        }),
      );
    },
    [],
  );

  const sendOffer = useCallback(
    (legId: string) => {
      const leg = legs.find((l) => l.id === legId);
      if (!leg) return { ok: false as const, reason: "Leg not found." };
      if ((rideStatuses[leg.ridePostId] ?? leg.ride.status) !== "OPEN") {
        return { ok: false as const, reason: "Ride is no longer open." };
      }

      const proposedPickupAt =
        leg.proposedPickupAt ?? leg.ride.desiredPickupAt;
      const deltaMins = Math.round(
        (proposedPickupAt.getTime() - leg.ride.desiredPickupAt.getTime()) /
          (60 * 1000),
      );
      const split = applyDriverFundedDiscount(
        leg.ride.estimatedFareCents,
        leg.ride.platformFeeCents,
        leg.proposedDiscountCents,
      );

      if (deltaMins === 0 && leg.proposedDiscountCents === 0) {
        return {
          ok: false as const,
          reason: "Set an earlier/later time or a discount before sending.",
        };
      }

      const offer: AdjustmentOffer = {
        id: `offer_${Date.now()}`,
        ridePostId: leg.ridePostId,
        legId: leg.id,
        driverLabel: "Anonymous driver",
        proposedTimeDeltaMins: deltaMins,
        proposedPickupAt,
        discountCents: leg.proposedDiscountCents,
        listFareCents: leg.ride.estimatedFareCents,
        platformFeeCents: leg.ride.platformFeeCents,
        driverPayoutAfterDiscountCents: split.driverPayoutCents,
        status: "PENDING",
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        pickupAreaLabel: leg.ride.pickupAreaLabel,
        destinationAreaLabel: leg.ride.destinationAreaLabel,
      };

      setOffers((prev) => [offer, ...prev.filter((o) => o.legId !== legId)]);
      setLegs((prev) =>
        prev.map((l) =>
          l.id === legId ? { ...l, status: "OFFER_SENT" as const } : l,
        ),
      );
      return { ok: true as const };
    },
    [legs, rideStatuses],
  );

  const respondToOffer = useCallback((offerId: string, accept: boolean) => {
    setOffers((prevOffers) => {
      const offer = prevOffers.find((o) => o.id === offerId);
      if (!offer) return prevOffers;

      setLegs((prevLegs) =>
        prevLegs.map((l) => {
          if (l.id !== offer.legId) return l;
          if (accept) {
            return {
              ...l,
              status: "READY" as const,
              proposedPickupAt: offer.proposedPickupAt,
              proposedDiscountCents: offer.discountCents,
            };
          }
          return {
            ...l,
            status: "PLANNED" as const,
            proposedPickupAt: null,
            proposedDiscountCents: 0,
          };
        }),
      );

      return prevOffers.map((o) =>
        o.id === offerId
          ? {
              ...o,
              status: accept ? ("ACCEPTED" as const) : ("DECLINED" as const),
            }
          : o,
      );
    });
  }, []);

  const simulateRideTaken = useCallback(
    (ridePostId: string) => {
      const next = { ...rideStatuses, [ridePostId]: "ACCEPTED" };
      setRideStatuses(next);
      syncFromStatuses(next);
    },
    [rideStatuses, syncFromStatuses],
  );

  const markRideOpen = useCallback((ridePostId: string) => {
    setRideStatuses((prev) => ({ ...prev, [ridePostId]: "OPEN" }));
  }, []);

  const value = useMemo<PlannerContextValue>(
    () => ({
      planDate,
      legs,
      offers,
      rideStatuses,
      syncNotice,
      clearSyncNotice: () => setSyncNotice(null),
      addRide,
      removeLeg,
      moveLeg,
      updateLegProposal,
      sendOffer,
      respondToOffer,
      simulateRideTaken,
      markRideOpen,
      getRideSnapshot,
    }),
    [
      planDate,
      legs,
      offers,
      rideStatuses,
      syncNotice,
      addRide,
      removeLeg,
      moveLeg,
      updateLegProposal,
      sendOffer,
      respondToOffer,
      simulateRideTaken,
      markRideOpen,
      getRideSnapshot,
    ],
  );

  return (
    <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>
  );
}

export function usePlanner() {
  const ctx = useContext(PlannerContext);
  if (!ctx) {
    throw new Error("usePlanner must be used within PlannerProvider");
  }
  return ctx;
}

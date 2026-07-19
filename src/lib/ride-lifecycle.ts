/**
 * Ride acceptance — reserve atomically so only one driver can claim a ride.
 * Tracking begins only when the driver starts traveling toward pickup.
 */

export const RESERVATION_TTL_SECONDS = 90;

export type AcceptableRideStatus = "OPEN";

export type RideLifecycleStatus =
  | "OPEN"
  | "RESERVED"
  | "ACCEPTED"
  | "DRIVER_EN_ROUTE"
  | "DRIVER_ARRIVED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "EXPIRED";

const DRIVER_TRANSITIONS: Record<string, RideLifecycleStatus[]> = {
  OPEN: ["RESERVED"],
  RESERVED: ["ACCEPTED", "OPEN"], // OPEN = reservation expired / released
  // DROP returns the ride to OPEN marketplace for other drivers
  ACCEPTED: ["DRIVER_EN_ROUTE", "CANCELLED", "OPEN"],
  DRIVER_EN_ROUTE: ["DRIVER_ARRIVED", "CANCELLED", "OPEN"],
  DRIVER_ARRIVED: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED"],
};

/** Driver voluntarily releases an accepted ride back to the marketplace. */
export function isDropToMarketplace(
  from: RideLifecycleStatus,
  to: RideLifecycleStatus,
): boolean {
  return (
    to === "OPEN" && (from === "ACCEPTED" || from === "DRIVER_EN_ROUTE")
  );
}

export function canTransition(
  from: RideLifecycleStatus,
  to: RideLifecycleStatus,
): boolean {
  return (DRIVER_TRANSITIONS[from] ?? []).includes(to);
}

/** Tracking is off until the driver is en route to pickup. */
export function shouldEnableTracking(status: RideLifecycleStatus): boolean {
  return (
    status === "DRIVER_EN_ROUTE" ||
    status === "DRIVER_ARRIVED" ||
    status === "IN_PROGRESS"
  );
}

export function shouldDisableTracking(status: RideLifecycleStatus): boolean {
  return status === "COMPLETED" || status === "CANCELLED" || status === "EXPIRED";
}

export function reservationExpiresAt(
  reservedAt: Date,
  ttlSeconds = RESERVATION_TTL_SECONDS,
): Date {
  return new Date(reservedAt.getTime() + ttlSeconds * 1000);
}

export function isReservationActive(
  reservedUntil: Date | null | undefined,
  now = new Date(),
): boolean {
  if (!reservedUntil) return false;
  return reservedUntil.getTime() > now.getTime();
}

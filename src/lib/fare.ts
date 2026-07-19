/**
 * Fare engine — objective list pricing.
 * Drivers do not negotiate the list fare. Optional Trip Planner discounts
 * are funded only from the driver’s payout (platform fee unchanged).
 *
 * Formula (MVP):
 *   base + (per-mile × distance) + (per-minute × duration) + fuel surcharge
 * Platform fee covers app costs + labor; remainder is driver payout.
 */

export type FareInput = {
  distanceMiles: number;
  durationMinutes: number;
  fuelPricePerGallon: number;
  /** Assumed vehicle MPG for fuel surcharge estimate */
  assumedMpg?: number;
  passengerCount?: number;
};

export type FareBreakdown = {
  baseCents: number;
  distanceCents: number;
  timeCents: number;
  fuelSurchargeCents: number;
  subtotalCents: number;
  platformFeeCents: number;
  driverPayoutCents: number;
  totalCents: number;
};

const BASE_CENTS = 350;
const PER_MILE_CENTS = 125;
const PER_MINUTE_CENTS = 25;
/** Platform take-rate as a fraction of subtotal (e.g. 0.12 = 12%) */
const PLATFORM_FEE_RATE = 0.12;
const DEFAULT_MPG = 25;

export function calculateFare(input: FareInput): FareBreakdown {
  const mpg = input.assumedMpg ?? DEFAULT_MPG;
  const passengers = Math.max(1, input.passengerCount ?? 1);

  const baseCents = BASE_CENTS;
  const distanceCents = Math.round(input.distanceMiles * PER_MILE_CENTS);
  const timeCents = Math.round(input.durationMinutes * PER_MINUTE_CENTS);

  const gallons = input.distanceMiles / mpg;
  const fuelDollars = gallons * input.fuelPricePerGallon;
  const fuelSurchargeCents = Math.round(fuelDollars * 100);

  // Light passenger multiplier for 3+ riders (shared cost still objective)
  const passengerMultiplier = passengers >= 3 ? 1.1 : 1;

  const rawSubtotal =
    (baseCents + distanceCents + timeCents + fuelSurchargeCents) *
    passengerMultiplier;
  const subtotalCents = Math.max(500, Math.round(rawSubtotal));

  const platformFeeCents = Math.round(subtotalCents * PLATFORM_FEE_RATE);
  const driverPayoutCents = subtotalCents - platformFeeCents;

  return {
    baseCents,
    distanceCents,
    timeCents,
    fuelSurchargeCents,
    subtotalCents,
    platformFeeCents,
    driverPayoutCents,
    totalCents: subtotalCents,
  };
}

export function formatCents(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

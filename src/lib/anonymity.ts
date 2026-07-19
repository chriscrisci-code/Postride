/**
 * Anonymous marketplace identity rules.
 *
 * Marketplace browse: hide names/photos until mutual favorites.
 * Vehicle type/ratings may show without full identity.
 *
 * Exception 1: mutual favorites → reveal identities anytime.
 * Exception 2: ride/seat ACCEPTED for an upcoming trip → reveal driver
 * (and rider to driver) so the trip can happen.
 */

export type PublicRiderCard = {
  ratingAvg: number;
  completedRides: number;
  identityRevealed: boolean;
  displayName?: string;
  photoUrl?: string | null;
  phone?: string | null;
};

export type PublicDriverCard = {
  ratingAvg: number;
  completedRides: number;
  vehicle: {
    year: number;
    make: string;
    model: string;
    color: string;
    seatCapacity: number;
    licensePlate?: string;
  } | null;
  identityRevealed: boolean;
  displayName?: string;
  photoUrl?: string | null;
  phone?: string | null;
};

export type IdentityUser = {
  id: string;
  displayName: string | null;
  photoUrl: string | null;
  phone?: string | null;
  ratingAvg: number;
  completedRides: number;
};

export function areMutualFavorites(
  aFavoritedB: boolean,
  bFavoritedA: boolean,
): boolean {
  return aFavoritedB && bFavoritedA;
}

/** Reveal when mutual favorite OR the trip has been accepted. */
export function shouldRevealIdentity(
  mutualFavorite: boolean,
  tripAccepted: boolean,
): boolean {
  return mutualFavorite || tripAccepted;
}

export function toPublicRiderCard(
  rider: IdentityUser,
  mutualFavorite: boolean,
  tripAccepted = false,
): PublicRiderCard {
  if (shouldRevealIdentity(mutualFavorite, tripAccepted)) {
    return {
      ratingAvg: rider.ratingAvg,
      completedRides: rider.completedRides,
      identityRevealed: true,
      displayName: rider.displayName ?? "Rider",
      photoUrl: rider.photoUrl,
      phone: rider.phone ?? null,
    };
  }

  return {
    ratingAvg: rider.ratingAvg,
    completedRides: rider.completedRides,
    identityRevealed: false,
  };
}

export function toPublicDriverCard(
  driver: IdentityUser,
  vehicle: PublicDriverCard["vehicle"],
  mutualFavorite: boolean,
  tripAccepted = false,
): PublicDriverCard {
  if (shouldRevealIdentity(mutualFavorite, tripAccepted)) {
    return {
      ratingAvg: driver.ratingAvg,
      completedRides: driver.completedRides,
      vehicle,
      identityRevealed: true,
      displayName: driver.displayName ?? "Driver",
      photoUrl: driver.photoUrl,
      phone: driver.phone ?? null,
    };
  }

  return {
    ratingAvg: driver.ratingAvg,
    completedRides: driver.completedRides,
    // Pre-accept: show vehicle type without plate
    vehicle: vehicle
      ? {
          year: vehicle.year,
          make: vehicle.make,
          model: vehicle.model,
          color: vehicle.color,
          seatCapacity: vehicle.seatCapacity,
        }
      : null,
    identityRevealed: false,
  };
}

/**
 * Anonymous marketplace identity rules.
 *
 * Until mutual favorites: hide names, photos, and identity.
 * Show ratings, completed ride counts, and (for drivers) vehicle info.
 * Exception: if rider and driver have mutually favorited, reveal identities.
 */

export type PublicRiderCard = {
  ratingAvg: number;
  completedRides: number;
  identityRevealed: boolean;
  displayName?: string;
  photoUrl?: string | null;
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
  } | null;
  identityRevealed: boolean;
  displayName?: string;
  photoUrl?: string | null;
};

export type IdentityUser = {
  id: string;
  displayName: string | null;
  photoUrl: string | null;
  ratingAvg: number;
  completedRides: number;
};

export function areMutualFavorites(
  aFavoritedB: boolean,
  bFavoritedA: boolean,
): boolean {
  return aFavoritedB && bFavoritedA;
}

export function toPublicRiderCard(
  rider: IdentityUser,
  mutualFavorite: boolean,
): PublicRiderCard {
  if (mutualFavorite) {
    return {
      ratingAvg: rider.ratingAvg,
      completedRides: rider.completedRides,
      identityRevealed: true,
      displayName: rider.displayName ?? "Rider",
      photoUrl: rider.photoUrl,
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
): PublicDriverCard {
  if (mutualFavorite) {
    return {
      ratingAvg: driver.ratingAvg,
      completedRides: driver.completedRides,
      vehicle,
      identityRevealed: true,
      displayName: driver.displayName ?? "Driver",
      photoUrl: driver.photoUrl,
    };
  }

  return {
    ratingAvg: driver.ratingAvg,
    completedRides: driver.completedRides,
    vehicle,
    identityRevealed: false,
  };
}

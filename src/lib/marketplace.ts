/**
 * Marketplace search — no algorithmic prioritization or hiding.
 * Drivers set radius, center, date, and time window.
 * Coverage = radius circle ∪ any custom polygon areas (non-circular total shape).
 * Results are sorted only by the driver's chosen sort field.
 */

export type LatLng = { lat: number; lng: number };

export type MarketplaceSearchCenter =
  | { type: "CURRENT_LOCATION"; lat: number; lng: number }
  | { type: "HOME"; lat: number; lng: number }
  | { type: "WORK"; lat: number; lng: number }
  | { type: "DROPPED_PIN"; lat: number; lng: number };

/** A custom polygon the driver draws on the map (at least 3 vertices). */
export type SearchAreaPolygon = {
  id: string;
  name?: string;
  vertices: LatLng[];
};

export type MarketplaceSortField =
  | "PICKUP_TIME"
  | "ESTIMATED_FARE"
  | "DISTANCE_TO_PICKUP"
  | "RIDE_DISTANCE"
  | "DESTINATION"
  | "DATE_POSTED"
  | "RIDER_RATING";

export type MarketplaceFilters = {
  minFareCents?: number;
  maxPassengerCount?: number;
  minPassengerCount?: number;
  /** Optional destination bounding box or area keyword */
  destinationAreaQuery?: string;
};

export type MarketplaceQuery = {
  center: MarketplaceSearchCenter;
  radiusMiles: number;
  /** Extra polygons unioned with the radius circle */
  customAreas?: SearchAreaPolygon[];
  /** Include radius circle in coverage (default true) */
  includeRadiusCircle?: boolean;
  date: string; // YYYY-MM-DD in driver's local intent
  timeWindowStart: string; // HH:mm
  timeWindowEnd: string; // HH:mm
  sort: MarketplaceSortField;
  sortAscending?: boolean;
  filters?: MarketplaceFilters;
  /** When true, include rides another driver dropped back to marketplace */
  acceptDroppedRides?: boolean;
};

export type MarketplaceRideCandidate = {
  id: string;
  pickupAreaLabel: string;
  destinationAreaLabel: string;
  destinationLabel: string;
  desiredPickupAt: Date;
  flexibleWindowMins: number;
  passengerCount: number;
  estimatedDistanceMiles: number;
  estimatedFareCents: number;
  createdAt: Date;
  riderRatingAvg: number;
  riderCompletedRides: number;
  pickupLat: number;
  pickupLng: number;
  /** Populated at query time relative to search center */
  distanceToPickupMiles: number;
  /** True when a previous driver dropped this ride back to OPEN */
  wasDropped?: boolean;
  droppedAt?: Date | null;
};

/** Haversine distance in miles */
export function distanceMiles(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 3958.8;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function isWithinRadius(
  centerLat: number,
  centerLng: number,
  pickupLat: number,
  pickupLng: number,
  radiusMiles: number,
): boolean {
  return distanceMiles(centerLat, centerLng, pickupLat, pickupLng) <= radiusMiles;
}

/** Ray-casting point-in-polygon (lat/lng treated as planar for small metro areas). */
export function isPointInPolygon(point: LatLng, polygon: LatLng[]): boolean {
  if (polygon.length < 3) return false;

  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].lng;
    const yi = polygon[i].lat;
    const xj = polygon[j].lng;
    const yj = polygon[j].lat;
    const intersect =
      yi > point.lat !== yj > point.lat &&
      point.lng < ((xj - xi) * (point.lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Total coverage = (optional radius circle) ∪ custom polygon areas.
 * Lets drivers build non-circular search footprints by adding areas.
 */
export function isWithinSearchCoverage(
  pickup: LatLng,
  center: LatLng,
  radiusMiles: number,
  customAreas: SearchAreaPolygon[],
  includeRadiusCircle = true,
): boolean {
  if (
    includeRadiusCircle &&
    isWithinRadius(center.lat, center.lng, pickup.lat, pickup.lng, radiusMiles)
  ) {
    return true;
  }

  return customAreas.some(
    (area) =>
      area.vertices.length >= 3 && isPointInPolygon(pickup, area.vertices),
  );
}

export function filterByDroppedRidePreference(
  rides: MarketplaceRideCandidate[],
  acceptDroppedRides: boolean,
): MarketplaceRideCandidate[] {
  if (acceptDroppedRides) return rides;
  return rides.filter((r) => !r.wasDropped);
}

export function applyMarketplaceFilters(
  rides: MarketplaceRideCandidate[],
  filters?: MarketplaceFilters,
): MarketplaceRideCandidate[] {
  if (!filters) return rides;

  return rides.filter((ride) => {
    if (
      filters.minFareCents !== undefined &&
      ride.estimatedFareCents < filters.minFareCents
    ) {
      return false;
    }
    if (
      filters.minPassengerCount !== undefined &&
      ride.passengerCount < filters.minPassengerCount
    ) {
      return false;
    }
    if (
      filters.maxPassengerCount !== undefined &&
      ride.passengerCount > filters.maxPassengerCount
    ) {
      return false;
    }
    if (filters.destinationAreaQuery) {
      const q = filters.destinationAreaQuery.toLowerCase();
      const hay = `${ride.destinationAreaLabel} ${ride.destinationLabel}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function sortMarketplaceRides(
  rides: MarketplaceRideCandidate[],
  sort: MarketplaceSortField,
  ascending = true,
): MarketplaceRideCandidate[] {
  const sorted = [...rides];
  const dir = ascending ? 1 : -1;

  sorted.sort((a, b) => {
    let cmp = 0;
    switch (sort) {
      case "PICKUP_TIME":
        cmp = a.desiredPickupAt.getTime() - b.desiredPickupAt.getTime();
        break;
      case "ESTIMATED_FARE":
        cmp = a.estimatedFareCents - b.estimatedFareCents;
        break;
      case "DISTANCE_TO_PICKUP":
        cmp = a.distanceToPickupMiles - b.distanceToPickupMiles;
        break;
      case "RIDE_DISTANCE":
        cmp = a.estimatedDistanceMiles - b.estimatedDistanceMiles;
        break;
      case "DESTINATION":
        cmp = a.destinationAreaLabel.localeCompare(b.destinationAreaLabel);
        break;
      case "DATE_POSTED":
        cmp = a.createdAt.getTime() - b.createdAt.getTime();
        break;
      case "RIDER_RATING":
        cmp = a.riderRatingAvg - b.riderRatingAvg;
        break;
    }
    return cmp * dir;
  });

  return sorted;
}

/**
 * Advance-posting incentive signal (UI/scoring helper).
 * Earlier posts relative to pickup time are rewarded in messaging —
 * never used to hide or bury other listings.
 */
export function hoursPostedInAdvance(
  createdAt: Date,
  desiredPickupAt: Date,
): number {
  return (desiredPickupAt.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
}

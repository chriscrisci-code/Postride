import { z } from "zod";

export const createRidePostSchema = z.object({
  pickupLabel: z.string().min(1).max(200),
  pickupLat: z.number().min(-90).max(90),
  pickupLng: z.number().min(-180).max(180),
  destinationLabel: z.string().min(1).max(200),
  destinationLat: z.number().min(-90).max(90),
  destinationLng: z.number().min(-180).max(180),
  desiredPickupAt: z.coerce.date(),
  flexibleWindowMins: z.number().int().min(0).max(240).default(30),
  passengerCount: z.number().int().min(1).max(6).default(1),
  notes: z.string().max(500).optional(),
});

export const marketplaceSearchSchema = z.object({
  centerType: z.enum(["CURRENT_LOCATION", "HOME", "WORK", "DROPPED_PIN"]),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  radiusMiles: z.number().min(1).max(100).default(15),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeWindowStart: z.string().regex(/^\d{2}:\d{2}$/),
  timeWindowEnd: z.string().regex(/^\d{2}:\d{2}$/),
  sort: z
    .enum([
      "PICKUP_TIME",
      "ESTIMATED_FARE",
      "DISTANCE_TO_PICKUP",
      "RIDE_DISTANCE",
      "DESTINATION",
      "DATE_POSTED",
      "RIDER_RATING",
    ])
    .default("PICKUP_TIME"),
  sortAscending: z.boolean().default(true),
  minFareCents: z.number().int().min(0).optional(),
  minPassengerCount: z.number().int().min(1).optional(),
  maxPassengerCount: z.number().int().min(1).optional(),
  destinationAreaQuery: z.string().max(100).optional(),
});

export const driverApplicationSchema = z.object({
  licenseNumber: z.string().min(3).max(40),
  licenseState: z.string().length(2),
  applicationNotes: z.string().max(1000).optional(),
});

export const vehicleRegistrationSchema = z.object({
  year: z.number().int().min(1990).max(2100),
  make: z.string().min(1).max(50),
  model: z.string().min(1).max(50),
  color: z.string().min(1).max(30),
  seatCapacity: z.number().int().min(1).max(8),
  licensePlate: z.string().min(2).max(15),
});

export type CreateRidePostInput = z.infer<typeof createRidePostSchema>;
export type MarketplaceSearchInput = z.infer<typeof marketplaceSearchSchema>;

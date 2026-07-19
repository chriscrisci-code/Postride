/**
 * Canonical demo LIVE driver — verified vehicle, insurance, payout ready.
 * Used when a rider’s ride is accepted / seat is claimed (identity revealed for the trip).
 */

export const DEMO_DRIVER_ID = "driver_van";

export type DemoVehicle = {
  id: string;
  year: number;
  make: string;
  model: string;
  color: string;
  seatCapacity: number;
  licensePlate: string;
  status: "APPROVED";
  inspectionStatus: "passed";
};

export type DemoDriverProfile = {
  id: string;
  displayName: string;
  phone: string;
  email: string;
  ratingAvg: number;
  completedRides: number;
  status: "LIVE";
  licenseState: string;
  backgroundCheckStatus: "clear";
  passengerCoverageType: string;
  passengerCoverageCarrier: string;
  stripeConnectAccountId: string;
  payoutBankLast4: string;
  vehicle: DemoVehicle;
  vehicleSummary: string;
};

export const DEMO_LIVE_DRIVER: DemoDriverProfile = {
  id: DEMO_DRIVER_ID,
  displayName: "Jordan Hale",
  phone: "(312) 555-0198",
  email: "jordan.hale@demo.postride",
  ratingAvg: 4.92,
  completedRides: 210,
  status: "LIVE",
  licenseState: "IL",
  backgroundCheckStatus: "clear",
  passengerCoverageType: "commercial",
  passengerCoverageCarrier: "Progressive Commercial",
  stripeConnectAccountId: "acct_demo_jordan",
  payoutBankLast4: "8821",
  vehicle: {
    id: "veh_transit_1",
    year: 2018,
    make: "Ford",
    model: "Transit",
    color: "Silver",
    seatCapacity: 6,
    licensePlate: "IL · RIDE 42",
    status: "APPROVED",
    inspectionStatus: "passed",
  },
  vehicleSummary: "2018 Ford Transit · 6 seats · Silver · IL RIDE 42",
};

/** Session shape for logging in as the demo driver */
export function demoLiveDriverSession() {
  const now = new Date("2026-06-01");
  return {
    id: DEMO_DRIVER_ID,
    email: DEMO_LIVE_DRIVER.email,
    phone: DEMO_LIVE_DRIVER.phone,
    displayName: DEMO_LIVE_DRIVER.displayName,
    stripeCustomerId: "cus_demo_jordan_rider",
    paymentMethodBrand: "visa",
    paymentMethodLast4: "4242",
    paymentMethodAddedAt: now,
    driver: {
      status: "LIVE" as const,
      licenseNumber: "H123-4567-8901",
      licenseState: DEMO_LIVE_DRIVER.licenseState,
      backgroundCheckStatus: "clear" as const,
      passengerCoverageType: DEMO_LIVE_DRIVER.passengerCoverageType,
      passengerCoverageCarrier: DEMO_LIVE_DRIVER.passengerCoverageCarrier,
      licenseUploaded: true,
      passengerInsuranceUploaded: true,
      vehicleInsuranceUploaded: true,
      stripeConnectAccountId: DEMO_LIVE_DRIVER.stripeConnectAccountId,
      payoutBankLast4: DEMO_LIVE_DRIVER.payoutBankLast4,
      payoutReadyAt: now,
      submittedAt: now,
      backgroundClearedAt: now,
      approvedAt: now,
      liveAt: now,
      rejectionReason: null,
    },
    vehicle: DEMO_LIVE_DRIVER.vehicle,
  };
}

export function getDemoDriver(id: string = DEMO_DRIVER_ID) {
  if (id === DEMO_DRIVER_ID || id === "driver_demo") return DEMO_LIVE_DRIVER;
  return DEMO_LIVE_DRIVER;
}

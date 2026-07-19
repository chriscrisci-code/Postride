/**
 * Driver onboarding lifecycle.
 * Bank / Stripe Connect ONLY after background check clears (then admin approve → payout → live).
 */

export type DriverOnboardingStatus =
  | "NONE"
  | "DRAFT"
  | "SUBMITTED"
  | "BACKGROUND_PENDING"
  | "DOCS_REVIEW"
  | "APPROVED_PENDING_PAYOUT"
  | "LIVE"
  | "REJECTED"
  | "SUSPENDED";

export type BackgroundCheckStatus =
  | "not_started"
  | "pending"
  | "clear"
  | "failed";

export type SessionUser = {
  id: string;
  email: string;
  phone: string;
  displayName: string;
  /** Rider payment (Stripe Customer) */
  stripeCustomerId: string | null;
  paymentMethodBrand: string | null;
  paymentMethodLast4: string | null;
  paymentMethodAddedAt: Date | null;
  driver: {
    status: DriverOnboardingStatus;
    licenseNumber: string | null;
    licenseState: string | null;
    backgroundCheckStatus: BackgroundCheckStatus;
    passengerCoverageType: string | null;
    passengerCoverageCarrier: string | null;
    licenseUploaded: boolean;
    passengerInsuranceUploaded: boolean;
    vehicleInsuranceUploaded: boolean;
    stripeConnectAccountId: string | null;
    payoutBankLast4: string | null;
    payoutReadyAt: Date | null;
    submittedAt: Date | null;
    backgroundClearedAt: Date | null;
    approvedAt: Date | null;
    liveAt: Date | null;
    rejectionReason: string | null;
  };
};

export function hasRiderPaymentMethod(user: SessionUser): boolean {
  return Boolean(user.paymentMethodLast4 && user.stripeCustomerId);
}

/** Full driver product access (post trips, accept, planner). */
export function isLiveDriver(user: SessionUser): boolean {
  return user.driver.status === "LIVE";
}

/** Can open onboarding / status pages, not live tools. */
export function hasStartedDriverApplication(user: SessionUser): boolean {
  return user.driver.status !== "NONE";
}

export function canCollectPayout(user: SessionUser): boolean {
  return (
    user.driver.status === "APPROVED_PENDING_PAYOUT" ||
    (user.driver.backgroundCheckStatus === "clear" &&
      user.driver.status === "DOCS_REVIEW")
  );
}

/** Prefer: payout only after APPROVED_PENDING_PAYOUT */
export function shouldShowPayoutStep(user: SessionUser): boolean {
  return user.driver.status === "APPROVED_PENDING_PAYOUT";
}

export function driverStatusLabel(status: DriverOnboardingStatus): string {
  switch (status) {
    case "NONE":
      return "Not a driver";
    case "DRAFT":
      return "Application draft";
    case "SUBMITTED":
      return "Submitted";
    case "BACKGROUND_PENDING":
      return "Background check";
    case "DOCS_REVIEW":
      return "Document review";
    case "APPROVED_PENDING_PAYOUT":
      return "Add payout account";
    case "LIVE":
      return "Live driver";
    case "REJECTED":
      return "Rejected";
    case "SUSPENDED":
      return "Suspended";
  }
}

export const DRIVER_ONBOARDING_STEPS = [
  { id: "intent", label: "Become a driver" },
  { id: "profile", label: "License & insurance" },
  { id: "background", label: "Background check" },
  { id: "review", label: "Platform review" },
  { id: "payout", label: "Payout (bank)" },
  { id: "live", label: "Go live" },
] as const;

export function stepIndexForStatus(status: DriverOnboardingStatus): number {
  switch (status) {
    case "NONE":
      return 0;
    case "DRAFT":
      return 1;
    case "SUBMITTED":
    case "BACKGROUND_PENDING":
      return 2;
    case "DOCS_REVIEW":
      return 3;
    case "APPROVED_PENDING_PAYOUT":
      return 4;
    case "LIVE":
      return 5;
    case "REJECTED":
    case "SUSPENDED":
      return 3;
  }
}

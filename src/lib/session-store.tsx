"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  BackgroundCheckStatus,
  DriverOnboardingStatus,
  SessionUser,
} from "@/lib/onboarding";
import { hasRiderPaymentMethod, isLiveDriver } from "@/lib/onboarding";
import { demoLiveDriverSession } from "@/lib/demo-driver";

type SessionContextValue = {
  user: SessionUser | null;
  isLoggedIn: boolean;
  hasPaymentMethod: boolean;
  isLiveDriver: boolean;
  signupRider: (input: {
    email: string;
    phone: string;
    displayName: string;
    password: string;
  }) => void;
  addPaymentMethod: (input: { brand: string; last4: string }) => void;
  login: (email: string) => void;
  loginAsDemoDriver: () => void;
  logout: () => void;
  startDriverApplication: () => void;
  saveDriverProfile: (input: {
    licenseNumber: string;
    licenseState: string;
    passengerCoverageType: string;
    passengerCoverageCarrier: string;
    licenseUploaded: boolean;
    passengerInsuranceUploaded: boolean;
    vehicleInsuranceUploaded: boolean;
  }) => void;
  submitDriverApplication: () => void;
  /** Demo: simulate background vendor callback */
  simulateBackgroundResult: (result: "clear" | "failed") => void;
  /** Demo: admin approves docs → payout step */
  simulateAdminApprove: () => void;
  simulateAdminReject: (reason: string) => void;
  linkDriverPayout: (input: { bankLast4: string }) => void;
  emptyDriverProfile: SessionUser["driver"];
};

const SessionContext = createContext<SessionContextValue | null>(null);

function emptyDriver(): SessionUser["driver"] {
  return {
    status: "NONE",
    licenseNumber: null,
    licenseState: null,
    backgroundCheckStatus: "not_started",
    passengerCoverageType: null,
    passengerCoverageCarrier: null,
    licenseUploaded: false,
    passengerInsuranceUploaded: false,
    vehicleInsuranceUploaded: false,
    stripeConnectAccountId: null,
    payoutBankLast4: null,
    payoutReadyAt: null,
    submittedAt: null,
    backgroundClearedAt: null,
    approvedAt: null,
    liveAt: null,
    rejectionReason: null,
  };
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);

  const signupRider: SessionContextValue["signupRider"] = useCallback(
    (input) => {
      setUser({
        id: `user_${Date.now()}`,
        email: input.email,
        phone: input.phone,
        displayName: input.displayName || input.email.split("@")[0],
        stripeCustomerId: null,
        paymentMethodBrand: null,
        paymentMethodLast4: null,
        paymentMethodAddedAt: null,
        driver: emptyDriver(),
      });
    },
    [],
  );

  const addPaymentMethod: SessionContextValue["addPaymentMethod"] = useCallback(
    (input) => {
      setUser((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          stripeCustomerId: prev.stripeCustomerId ?? `cus_demo_${prev.id}`,
          paymentMethodBrand: input.brand,
          paymentMethodLast4: input.last4,
          paymentMethodAddedAt: new Date(),
        };
      });
    },
    [],
  );

  const login: SessionContextValue["login"] = useCallback((email) => {
    // Demo login restores a rider with card; driver not live until onboarded
    setUser({
      id: "user_demo_session",
      email,
      phone: "555-0100",
      displayName: email.split("@")[0] || "Rider",
      stripeCustomerId: "cus_demo_session",
      paymentMethodBrand: "visa",
      paymentMethodLast4: "4242",
      paymentMethodAddedAt: new Date(),
      driver: emptyDriver(),
    });
  }, []);

  const loginAsDemoDriver = useCallback(() => {
    const d = demoLiveDriverSession();
    setUser({
      id: d.id,
      email: d.email,
      phone: d.phone,
      displayName: d.displayName,
      stripeCustomerId: d.stripeCustomerId,
      paymentMethodBrand: d.paymentMethodBrand,
      paymentMethodLast4: d.paymentMethodLast4,
      paymentMethodAddedAt: d.paymentMethodAddedAt,
      driver: d.driver,
    });
  }, []);

  const logout = useCallback(() => setUser(null), []);

  const startDriverApplication = useCallback(() => {
    setUser((prev) => {
      if (!prev) return prev;
      if (prev.driver.status !== "NONE" && prev.driver.status !== "REJECTED") {
        return prev;
      }
      return {
        ...prev,
        driver: {
          ...emptyDriver(),
          status: "DRAFT",
        },
      };
    });
  }, []);

  const saveDriverProfile: SessionContextValue["saveDriverProfile"] =
    useCallback((input) => {
      setUser((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          driver: {
            ...prev.driver,
            status:
              prev.driver.status === "NONE" ? "DRAFT" : prev.driver.status,
            licenseNumber: input.licenseNumber,
            licenseState: input.licenseState,
            passengerCoverageType: input.passengerCoverageType,
            passengerCoverageCarrier: input.passengerCoverageCarrier,
            licenseUploaded: input.licenseUploaded,
            passengerInsuranceUploaded: input.passengerInsuranceUploaded,
            vehicleInsuranceUploaded: input.vehicleInsuranceUploaded,
          },
        };
      });
    }, []);

  const submitDriverApplication = useCallback(() => {
    setUser((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        driver: {
          ...prev.driver,
          status: "BACKGROUND_PENDING",
          backgroundCheckStatus: "pending",
          submittedAt: new Date(),
        },
      };
    });
  }, []);

  const simulateBackgroundResult: SessionContextValue["simulateBackgroundResult"] =
    useCallback((result) => {
      setUser((prev) => {
        if (!prev) return prev;
        if (result === "failed") {
          return {
            ...prev,
            driver: {
              ...prev.driver,
              status: "REJECTED",
              backgroundCheckStatus: "failed",
              rejectionReason: "Background check did not clear.",
            },
          };
        }
        return {
          ...prev,
          driver: {
            ...prev.driver,
            status: "DOCS_REVIEW",
            backgroundCheckStatus: "clear",
            backgroundClearedAt: new Date(),
          },
        };
      });
    }, []);

  const simulateAdminApprove = useCallback(() => {
    setUser((prev) => {
      if (!prev) return prev;
      if (prev.driver.backgroundCheckStatus !== "clear") return prev;
      return {
        ...prev,
        driver: {
          ...prev.driver,
          status: "APPROVED_PENDING_PAYOUT",
          approvedAt: new Date(),
        },
      };
    });
  }, []);

  const simulateAdminReject: SessionContextValue["simulateAdminReject"] =
    useCallback((reason) => {
      setUser((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          driver: {
            ...prev.driver,
            status: "REJECTED",
            rejectionReason: reason,
          },
        };
      });
    }, []);

  const linkDriverPayout: SessionContextValue["linkDriverPayout"] =
    useCallback((input) => {
      setUser((prev) => {
        if (!prev) return prev;
        if (prev.driver.status !== "APPROVED_PENDING_PAYOUT") return prev;
        return {
          ...prev,
          driver: {
            ...prev.driver,
            status: "LIVE",
            stripeConnectAccountId: `acct_demo_${prev.id}`,
            payoutBankLast4: input.bankLast4,
            payoutReadyAt: new Date(),
            liveAt: new Date(),
          },
        };
      });
    }, []);

  const value = useMemo<SessionContextValue>(
    () => ({
      user,
      isLoggedIn: Boolean(user),
      hasPaymentMethod: user ? hasRiderPaymentMethod(user) : false,
      isLiveDriver: user ? isLiveDriver(user) : false,
      signupRider,
      addPaymentMethod,
      login,
      loginAsDemoDriver,
      logout,
      startDriverApplication,
      saveDriverProfile,
      submitDriverApplication,
      simulateBackgroundResult,
      simulateAdminApprove,
      simulateAdminReject,
      linkDriverPayout,
      emptyDriverProfile: emptyDriver(),
    }),
    [
      user,
      signupRider,
      addPaymentMethod,
      login,
      loginAsDemoDriver,
      logout,
      startDriverApplication,
      saveDriverProfile,
      submitDriverApplication,
      simulateBackgroundResult,
      simulateAdminApprove,
      simulateAdminReject,
      linkDriverPayout,
    ],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used within SessionProvider");
  return ctx;
}

// re-export types for convenience
export type { SessionUser, DriverOnboardingStatus, BackgroundCheckStatus };

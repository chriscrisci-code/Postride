"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PageShell, StatusPill } from "@/components/ui";
import {
  DRIVER_ONBOARDING_STEPS,
  driverStatusLabel,
  stepIndexForStatus,
} from "@/lib/onboarding";
import { useSession } from "@/lib/session-store";

export default function DriverOnboardingPage() {
  const {
    user,
    saveDriverProfile,
    submitDriverApplication,
    simulateBackgroundResult,
    simulateAdminApprove,
    simulateAdminReject,
  } = useSession();

  const [licenseNumber, setLicenseNumber] = useState(
    user?.driver.licenseNumber ?? "",
  );
  const [licenseState, setLicenseState] = useState(
    user?.driver.licenseState ?? "IL",
  );
  const [coverageType, setCoverageType] = useState(
    user?.driver.passengerCoverageType ?? "commercial",
  );
  const [carrier, setCarrier] = useState(
    user?.driver.passengerCoverageCarrier ?? "",
  );
  const [licenseUploaded, setLicenseUploaded] = useState(
    user?.driver.licenseUploaded ?? false,
  );
  const [passengerIns, setPassengerIns] = useState(
    user?.driver.passengerInsuranceUploaded ?? false,
  );
  const [vehicleIns, setVehicleIns] = useState(
    user?.driver.vehicleInsuranceUploaded ?? false,
  );
  const [msg, setMsg] = useState<string | null>(null);

  const status = user?.driver.status ?? "NONE";
  const step = stepIndexForStatus(status);

  const canSubmit = useMemo(() => {
    return (
      licenseNumber.length >= 3 &&
      licenseState.length === 2 &&
      carrier.length > 1 &&
      licenseUploaded &&
      passengerIns &&
      vehicleIns
    );
  }, [
    licenseNumber,
    licenseState,
    carrier,
    licenseUploaded,
    passengerIns,
    vehicleIns,
  ]);

  if (!user) {
    return (
      <PageShell title="Onboarding">
        <p className="text-sm text-[var(--muted)]">
          <Link href="/auth/login" className="text-[var(--accent)]">
            Sign in
          </Link>{" "}
          first.
        </p>
      </PageShell>
    );
  }

  if (status === "NONE") {
    return (
      <PageShell title="Onboarding">
        <Link href="/driver/become" className="text-[var(--accent)]">
          Become a driver first →
        </Link>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Driver onboarding"
      subtitle="Bank / Stripe Connect is collected only after background clear and platform approval."
      action={
        <StatusPill
          tone={
            status === "LIVE"
              ? "good"
              : status === "REJECTED"
                ? "bad"
                : "warn"
          }
        >
          {driverStatusLabel(status)}
        </StatusPill>
      }
    >
      <ol className="mb-8 flex flex-wrap gap-2">
        {DRIVER_ONBOARDING_STEPS.map((s, i) => (
          <li
            key={s.id}
            className={`rounded-md px-2 py-1 text-xs ${
              i <= step
                ? "bg-[var(--accent)] text-white"
                : "bg-[var(--mist)] text-[var(--muted)]"
            }`}
          >
            {i + 1}. {s.label}
          </li>
        ))}
      </ol>

      {msg ? (
        <p className="mb-4 text-sm text-[var(--accent)]">{msg}</p>
      ) : null}

      {(status === "DRAFT" || status === "REJECTED") && (
        <section className="mb-10 grid max-w-xl gap-4">
          <h2 className="font-[family-name:var(--font-display)] text-2xl">
            License & passenger coverage
          </h2>
          <p className="text-sm text-[var(--muted)]">
            Upload liability that covers <strong>paid passengers</strong>{" "}
            (commercial / livery). Ordinary personal “full coverage” is not
            sufficient by itself.
          </p>
          <Field
            label="License number"
            value={licenseNumber}
            onChange={setLicenseNumber}
          />
          <Field
            label="License state"
            value={licenseState}
            onChange={setLicenseState}
          />
          <label className="grid gap-1 text-sm">
            <span className="font-medium">Passenger coverage type</span>
            <select
              value={coverageType}
              onChange={(e) => setCoverageType(e.target.value)}
              className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
            >
              <option value="commercial">Commercial auto</option>
              <option value="livery">Livery / for-hire</option>
              <option value="other">Other (explain with broker)</option>
            </select>
          </label>
          <Field
            label="Insurance carrier"
            value={carrier}
            onChange={setCarrier}
          />
          <ToggleUpload
            label="Driver's license photo"
            checked={licenseUploaded}
            onChange={setLicenseUploaded}
          />
          <ToggleUpload
            label="Passenger liability / commercial insurance"
            checked={passengerIns}
            onChange={setPassengerIns}
          />
          <ToggleUpload
            label="Vehicle insurance card"
            checked={vehicleIns}
            onChange={setVehicleIns}
          />
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                saveDriverProfile({
                  licenseNumber,
                  licenseState,
                  passengerCoverageType: coverageType,
                  passengerCoverageCarrier: carrier,
                  licenseUploaded,
                  passengerInsuranceUploaded: passengerIns,
                  vehicleInsuranceUploaded: vehicleIns,
                });
                setMsg("Draft saved.");
              }}
              className="rounded-md border border-[var(--line)] px-4 py-2 text-sm"
            >
              Save draft
            </button>
            <button
              type="button"
              disabled={!canSubmit}
              onClick={() => {
                saveDriverProfile({
                  licenseNumber,
                  licenseState,
                  passengerCoverageType: coverageType,
                  passengerCoverageCarrier: carrier,
                  licenseUploaded,
                  passengerInsuranceUploaded: passengerIns,
                  vehicleInsuranceUploaded: vehicleIns,
                });
                submitDriverApplication();
                setMsg("Submitted — background check started.");
              }}
              className="rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
            >
              Submit & start background check
            </button>
          </div>
        </section>
      )}

      {status === "BACKGROUND_PENDING" && (
        <section className="mb-10 max-w-xl space-y-4">
          <h2 className="font-[family-name:var(--font-display)] text-2xl">
            Background check
          </h2>
          <p className="text-sm text-[var(--muted)]">
            Status: <strong>pending</strong>. Payout / bank linking is not
            available yet.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                simulateBackgroundResult("clear");
                setMsg("Background cleared — docs review next.");
              }}
              className="rounded-md bg-[var(--accent)] px-4 py-2 text-sm text-white"
            >
              Demo: background clears
            </button>
            <button
              type="button"
              onClick={() => simulateBackgroundResult("failed")}
              className="rounded-md border border-rose-200 px-4 py-2 text-sm text-rose-800"
            >
              Demo: background fails
            </button>
          </div>
        </section>
      )}

      {status === "DOCS_REVIEW" && (
        <section className="mb-10 max-w-xl space-y-4">
          <h2 className="font-[family-name:var(--font-display)] text-2xl">
            Platform review
          </h2>
          <p className="text-sm text-[var(--muted)]">
            Background is clear. Admins review license + passenger liability
            docs. Still no bank collection until approved.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                simulateAdminApprove();
                setMsg("Approved — add payout account next.");
              }}
              className="rounded-md bg-[var(--accent)] px-4 py-2 text-sm text-white"
            >
              Demo: admin approves
            </button>
            <button
              type="button"
              onClick={() =>
                simulateAdminReject("Insurance does not cover paid passengers.")
              }
              className="rounded-md border border-rose-200 px-4 py-2 text-sm text-rose-800"
            >
              Demo: admin rejects
            </button>
          </div>
        </section>
      )}

      {status === "APPROVED_PENDING_PAYOUT" && (
        <section className="mb-10 max-w-xl space-y-4">
          <h2 className="font-[family-name:var(--font-display)] text-2xl">
            Add payout account
          </h2>
          <p className="text-sm text-[var(--muted)]">
            You’re approved to drive. Link a bank account via Stripe Connect to
            go live. This is separate from your rider card.
          </p>
          <Link
            href="/driver/onboarding/payout"
            className="inline-flex rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white"
          >
            Link bank / Stripe Connect
          </Link>
        </section>
      )}

      {status === "LIVE" && (
        <section className="space-y-3">
          <p className="text-sm text-[var(--accent)]">
            You’re a live driver. Bank ••
            {user.driver.payoutBankLast4} linked.
          </p>
          <Link href="/driver/offers" className="text-sm text-[var(--accent)] underline">
            Go to My trips
          </Link>
        </section>
      )}

      {status === "REJECTED" && (
        <p className="text-sm text-rose-800">
          {user.driver.rejectionReason ?? "Application rejected."} You can update
          docs above and resubmit.
        </p>
      )}
    </PageShell>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
      />
    </label>
  );
}

function ToggleUpload({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-3 rounded-md border border-dashed border-[var(--line)] bg-white px-3 py-4 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 accent-[var(--accent)]"
      />
      <span>
        {label}{" "}
        <span className="text-[var(--muted)]">
          (demo: check = uploaded)
        </span>
      </span>
    </label>
  );
}

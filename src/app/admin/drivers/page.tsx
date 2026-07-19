"use client";

import { PageShell, StatusPill } from "@/components/ui";
import { DEMO_PENDING_DRIVERS } from "@/lib/demo-data";
import { driverStatusLabel } from "@/lib/onboarding";
import { useSession } from "@/lib/session-store";

export default function AdminDriversPage() {
  const {
    user,
    simulateAdminApprove,
    simulateAdminReject,
    simulateBackgroundResult,
  } = useSession();

  return (
    <PageShell
      title="Driver & vehicle approvals"
      subtitle="Approve only after background clear. Payout linking happens after approval — not before."
    >
      {user && user.driver.status !== "NONE" ? (
        <div className="mb-8 rounded-md border border-[var(--line)] bg-white/80 p-4">
          <p className="font-medium">Session applicant (demo)</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {user.displayName} · {driverStatusLabel(user.driver.status)} · BG:{" "}
            {user.driver.backgroundCheckStatus}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {user.driver.status === "BACKGROUND_PENDING" ? (
              <button
                type="button"
                onClick={() => simulateBackgroundResult("clear")}
                className="rounded-md border border-[var(--line)] px-3 py-1.5 text-sm"
              >
                Clear background
              </button>
            ) : null}
            {user.driver.status === "DOCS_REVIEW" ? (
              <>
                <button
                  type="button"
                  onClick={() => simulateAdminApprove()}
                  className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm text-white"
                >
                  Approve → payout step
                </button>
                <button
                  type="button"
                  onClick={() =>
                    simulateAdminReject("Insurance not adequate for passengers.")
                  }
                  className="rounded-md border border-rose-200 px-3 py-1.5 text-sm text-rose-800"
                >
                  Reject
                </button>
              </>
            ) : null}
            <StatusPill tone="warn">
              {driverStatusLabel(user.driver.status)}
            </StatusPill>
          </div>
        </div>
      ) : (
        <p className="mb-6 text-sm text-[var(--muted)]">
          Sign up as a rider, start driver onboarding, then return here to
          approve the session applicant.
        </p>
      )}

      <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {DEMO_PENDING_DRIVERS.map((d) => (
          <li
            key={d.id}
            className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-medium">{d.displayName}</p>
              <p className="text-sm text-[var(--muted)]">
                Submitted {d.submittedAt} · Background: {d.backgroundCheckStatus}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone="warn">{d.status}</StatusPill>
              <button
                type="button"
                className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm text-white"
              >
                Approve
              </button>
              <button
                type="button"
                className="rounded-md border border-[var(--line)] px-3 py-1.5 text-sm"
              >
                Suspend
              </button>
            </div>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}

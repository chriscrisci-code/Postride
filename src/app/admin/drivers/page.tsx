import { PageShell, StatusPill } from "@/components/ui";
import { DEMO_PENDING_DRIVERS } from "@/lib/demo-data";

export default function AdminDriversPage() {
  return (
    <PageShell
      title="Driver & vehicle approvals"
      subtitle="Approve, reject, or suspend. Every action should be auditable."
    >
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

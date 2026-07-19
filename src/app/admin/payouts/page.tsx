import { PageShell } from "@/components/ui";

export default function AdminPayoutsPage() {
  return (
    <PageShell
      title="Payouts & refunds"
      subtitle="Payments are held until the ride completes, then released to the driver. Refunds are admin-managed."
    >
      <div className="grid max-w-2xl gap-6">
        <div className="border-t border-[var(--line)] pt-4">
          <p className="text-sm text-[var(--muted)]">Held (escrow)</p>
          <p className="font-[family-name:var(--font-display)] text-3xl">$1,240.00</p>
        </div>
        <div className="border-t border-[var(--line)] pt-4">
          <p className="text-sm text-[var(--muted)]">Paid out this week</p>
          <p className="font-[family-name:var(--font-display)] text-3xl">$8,420.00</p>
        </div>
        <button
          type="button"
          className="w-fit rounded-md border border-[var(--line)] bg-white px-4 py-2 text-sm hover:border-[var(--accent)]"
        >
          Process refund
        </button>
      </div>
    </PageShell>
  );
}

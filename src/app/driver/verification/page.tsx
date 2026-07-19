import { PageShell, StatusPill } from "@/components/ui";

export default function DriverVerificationPage() {
  return (
    <PageShell
      title="Driver verification"
      subtitle="License, insurance, and background check — status moves through Pending → Approved (or Suspended)."
      action={<StatusPill tone="warn">Pending</StatusPill>}
    >
      <form className="grid max-w-xl gap-5">
        <Field label="Driver's license number" name="license" />
        <Field label="License state" name="state" placeholder="IL" />
        <Upload label="Driver's license upload" />
        <Upload label="Insurance upload" />
        <div className="rounded-md border border-[var(--line)] bg-white/80 p-4 text-sm">
          <p className="font-medium">Background check</p>
          <p className="mt-1 text-[var(--muted)]">Status: not started</p>
        </div>
        <button
          type="button"
          className="w-fit rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-deep)]"
        >
          Submit application
        </button>
      </form>
    </PageShell>
  );
}

function Field({
  label,
  name,
  placeholder,
}: {
  label: string;
  name: string;
  placeholder?: string;
}) {
  return (
    <label className="grid gap-2 text-sm">
      <span className="font-medium">{label}</span>
      <input
        name={name}
        placeholder={placeholder}
        className="rounded-md border border-[var(--line)] bg-white px-3 py-2 outline-none focus:border-[var(--accent)]"
      />
    </label>
  );
}

function Upload({ label }: { label: string }) {
  return (
    <label className="grid gap-2 text-sm">
      <span className="font-medium">{label}</span>
      <input
        type="file"
        className="rounded-md border border-dashed border-[var(--line)] bg-white px-3 py-6 text-[var(--muted)]"
      />
    </label>
  );
}

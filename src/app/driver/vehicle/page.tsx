import { PageShell, StatusPill } from "@/components/ui";

export default function VehiclePage() {
  return (
    <PageShell
      title="Vehicle registration"
      subtitle="Year, make, model, color, seats, photos, registration, and insurance — each vehicle is approved before marketplace use."
      action={<StatusPill tone="warn">Pending inspection</StatusPill>}
    >
      <form className="grid max-w-xl gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Year" name="year" type="number" defaultValue="2019" />
          <Field label="Make" name="make" defaultValue="Toyota" />
          <Field label="Model" name="model" defaultValue="Camry" />
          <Field label="Color" name="color" defaultValue="Silver" />
          <Field label="Seat capacity" name="seats" type="number" defaultValue="4" />
          <Field label="License plate" name="plate" />
        </div>
        <Upload label="Vehicle registration" />
        <Upload label="Vehicle insurance" />
        <Upload label="Vehicle photos" multiple />
        <button
          type="button"
          className="w-fit rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-deep)]"
        >
          Submit vehicle
        </button>
      </form>
    </PageShell>
  );
}

function Field({
  label,
  name,
  type = "text",
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string;
}) {
  return (
    <label className="grid gap-2 text-sm">
      <span className="font-medium">{label}</span>
      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        className="rounded-md border border-[var(--line)] bg-white px-3 py-2 outline-none focus:border-[var(--accent)]"
      />
    </label>
  );
}

function Upload({ label, multiple }: { label: string; multiple?: boolean }) {
  return (
    <label className="grid gap-2 text-sm">
      <span className="font-medium">{label}</span>
      <input
        type="file"
        multiple={multiple}
        className="rounded-md border border-dashed border-[var(--line)] bg-white px-3 py-6 text-[var(--muted)]"
      />
    </label>
  );
}

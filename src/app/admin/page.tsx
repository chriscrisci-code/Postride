import Link from "next/link";
import { PageShell } from "@/components/ui";

const cards = [
  { href: "/admin/drivers", title: "Approve drivers", body: "Applications, licenses, background checks." },
  { href: "/admin/drivers", title: "Approve vehicles", body: "Registration, insurance, photos, inspection." },
  { href: "/admin/rides", title: "Review rides", body: "Disputes, cancellations, and trip history." },
  { href: "/admin/payouts", title: "Payouts & refunds", body: "Held payments, captures, refunds, analytics." },
];

export default function AdminHomePage() {
  return (
    <PageShell
      title="Admin"
      subtitle="Verification, suspensions, disputes, refunds, and payouts — keep the marketplace trustworthy."
    >
      <div className="grid gap-6 sm:grid-cols-2">
        {cards.map((card) => (
          <Link
            key={card.title}
            href={card.href}
            className="block border-t border-[var(--line)] pt-4 transition-colors hover:border-[var(--accent)]"
          >
            <h2 className="font-[family-name:var(--font-display)] text-2xl">
              {card.title}
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">{card.body}</p>
          </Link>
        ))}
      </div>

      <div className="mt-12 grid gap-6 border-t border-[var(--line)] pt-8 sm:grid-cols-3">
        {[
          { label: "Pending drivers", value: "2" },
          { label: "Open disputes", value: "0" },
          { label: "Held payments", value: "$1,240" },
        ].map((stat) => (
          <div key={stat.label}>
            <p className="text-sm text-[var(--muted)]">{stat.label}</p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-3xl">
              {stat.value}
            </p>
          </div>
        ))}
      </div>
    </PageShell>
  );
}

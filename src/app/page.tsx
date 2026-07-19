import Link from "next/link";
import { AppHeader } from "@/components/ui";

export default function HomePage() {
  return (
    <>
      <AppHeader role="public" />
      <main className="relative flex flex-1 flex-col">
        <section className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-16 sm:py-24">
          <p className="mb-4 text-sm font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
            Not on-demand. A marketplace.
          </p>
          <h1 className="max-w-3xl font-[family-name:var(--font-display)] text-5xl leading-[1.05] text-[var(--ink)] sm:text-7xl">
            Postride
          </h1>
          <p className="mt-6 max-w-xl text-lg text-[var(--muted)] sm:text-xl">
            Riders post requests. Drivers post seats on trips they&apos;re making —
            especially long airport runs. Claim a seat, meet at departure or get
            picked up.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              href="/auth/signup"
              className="rounded-md bg-[var(--accent)] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-deep)]"
            >
              Sign up to ride
            </Link>
            <Link
              href="/driver"
              className="rounded-md border border-[var(--line)] bg-white/70 px-5 py-3 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
            >
              Become a driver
            </Link>
          </div>
        </section>

        <section className="border-t border-[var(--line)] bg-white/50">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:grid-cols-3">
            {[
              {
                title: "Both sides list",
                body: "Need a ride? Post a request. Driving to the airport in a van? Offer seats.",
              },
              {
                title: "Meet or pick up",
                body: "Join at the posted departure — or request a door pickup sequenced on the driver’s trip.",
              },
              {
                title: "Fill the corridor",
                body: "Long hauls pay when seats fill outbound and return. No dispatch — drivers choose.",
              },
            ].map((item) => (
              <div key={item.title}>
                <h2 className="font-[family-name:var(--font-display)] text-2xl text-[var(--ink)]">
                  {item.title}
                </h2>
                <p className="mt-3 text-[var(--muted)]">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        <footer className="border-t border-[var(--line)] py-6 text-center text-sm text-[var(--muted)]">
          <Link href="/admin" className="hover:text-[var(--ink)]">
            Admin
          </Link>
        </footer>
      </main>
    </>
  );
}

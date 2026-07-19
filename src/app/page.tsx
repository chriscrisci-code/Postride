import Link from "next/link";
import { AppHeader } from "@/components/ui";

export default function HomePage() {
  return (
    <>
      <AppHeader
        role="public"
        items={[
          { href: "/rider", label: "Rider" },
          { href: "/driver", label: "Driver" },
          { href: "/admin", label: "Admin" },
        ]}
      />
      <main className="relative flex flex-1 flex-col">
        <section className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-16 sm:py-24">
          <p className="mb-4 text-sm font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
            Not on-demand. A marketplace.
          </p>
          <h1 className="max-w-3xl font-[family-name:var(--font-display)] text-5xl leading-[1.05] text-[var(--ink)] sm:text-7xl">
            Postride
          </h1>
          <p className="mt-6 max-w-xl text-lg text-[var(--muted)] sm:text-xl">
            Riders post trips ahead of time. Drivers browse and choose what fits.
            Fair fares. Identities stay private until both sides earn trust.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              href="/rider/rides/new"
              className="rounded-md bg-[var(--accent)] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-deep)]"
            >
              Post a ride
            </Link>
            <Link
              href="/driver/marketplace"
              className="rounded-md border border-[var(--line)] bg-white/70 px-5 py-3 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
            >
              Browse marketplace
            </Link>
          </div>
        </section>

        <section className="border-t border-[var(--line)] bg-white/50">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:grid-cols-3">
            {[
              {
                title: "Drivers choose",
                body: "No dispatch. Search by radius, date, and time — then accept what works.",
              },
              {
                title: "Anonymous until mutual",
                body: "Ratings and trip counts show. Names and photos wait for mutual favorites.",
              },
              {
                title: "Objective fares",
                body: "Distance, time, and fuel set the price. Riders see it before they post.",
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
      </main>
    </>
  );
}

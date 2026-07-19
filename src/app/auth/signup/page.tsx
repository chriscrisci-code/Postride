import Link from "next/link";
import { AppHeader, PageShell } from "@/components/ui";

export default function SignupPage() {
  return (
    <>
      <AppHeader role="public" items={[{ href: "/auth/login", label: "Log in" }]} />
      <PageShell
        title="Create account"
        subtitle="Choose rider, driver, or both. Verification comes next for drivers."
      >
        <form className="grid max-w-sm gap-4">
          <label className="grid gap-2 text-sm">
            <span className="font-medium">I want to</span>
            <select className="rounded-md border border-[var(--line)] bg-white px-3 py-2">
              <option>Ride</option>
              <option>Drive</option>
              <option>Both</option>
            </select>
          </label>
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Email</span>
            <input
              type="email"
              className="rounded-md border border-[var(--line)] bg-white px-3 py-2 outline-none focus:border-[var(--accent)]"
            />
          </label>
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Phone</span>
            <input
              type="tel"
              className="rounded-md border border-[var(--line)] bg-white px-3 py-2 outline-none focus:border-[var(--accent)]"
            />
          </label>
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Password</span>
            <input
              type="password"
              className="rounded-md border border-[var(--line)] bg-white px-3 py-2 outline-none focus:border-[var(--accent)]"
            />
          </label>
          <button
            type="button"
            className="rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-deep)]"
          >
            Continue
          </button>
          <p className="text-sm text-[var(--muted)]">
            Already have an account?{" "}
            <Link href="/auth/login" className="text-[var(--accent)] hover:underline">
              Log in
            </Link>
          </p>
        </form>
      </PageShell>
    </>
  );
}

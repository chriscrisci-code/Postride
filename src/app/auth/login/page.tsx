import Link from "next/link";
import { AppHeader, PageShell } from "@/components/ui";

export default function LoginPage() {
  return (
    <>
      <AppHeader
        role="public"
        items={[
          { href: "/rider", label: "Rider" },
          { href: "/driver", label: "Driver" },
        ]}
      />
      <PageShell
        title="Sign in"
        subtitle="Rider and driver accounts with email or phone verification."
      >
        <form className="grid max-w-sm gap-4">
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Email or phone</span>
            <input
              className="rounded-md border border-[var(--line)] bg-white px-3 py-2 outline-none focus:border-[var(--accent)]"
              placeholder="you@email.com"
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
            Log in
          </button>
          <p className="text-sm text-[var(--muted)]">
            No account?{" "}
            <Link href="/auth/signup" className="text-[var(--accent)] hover:underline">
              Sign up
            </Link>
          </p>
        </form>
      </PageShell>
    </>
  );
}

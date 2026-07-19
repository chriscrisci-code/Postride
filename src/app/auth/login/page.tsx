"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AppHeader, PageShell } from "@/components/ui";
import { useSession } from "@/lib/session-store";

function LoginForm() {
  const {
    login,
    loginAsDemoDriver,
    logout,
    isLoggedIn,
    user,
    hasPaymentMethod,
    isLiveDriver,
  } = useSession();
  const router = useRouter();
  const search = useSearchParams();
  const next = search.get("next");

  const [email, setEmail] = useState("you@email.com");
  const [password, setPassword] = useState("password");

  if (isLoggedIn && user) {
    return (
      <div className="max-w-sm space-y-4 text-sm">
        <p>
          Signed in as <strong>{user.displayName}</strong> ({user.email})
        </p>
        <p className="text-[var(--muted)]">
          Rider card:{" "}
          {hasPaymentMethod
            ? `${user.paymentMethodBrand} ••${user.paymentMethodLast4}`
            : "none"}
        </p>
        <p className="text-[var(--muted)]">
          Driver: {isLiveDriver ? "LIVE" : user.driver.status}
          {user.driver.payoutBankLast4
            ? ` · payout ••${user.driver.payoutBankLast4}`
            : ""}
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/rider"
            className="rounded-md bg-[var(--accent)] px-4 py-2 text-white"
          >
            Rider home
          </Link>
          <Link
            href="/driver"
            className="rounded-md border border-[var(--line)] px-4 py-2"
          >
            Driver
          </Link>
          {!hasPaymentMethod ? (
            <Link href="/auth/payment" className="px-4 py-2 text-[var(--accent)]">
              Add card
            </Link>
          ) : null}
          <button
            type="button"
            onClick={() => logout()}
            className="px-4 py-2 text-[var(--muted)]"
          >
            Log out
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="grid max-w-sm gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        login(email);
        router.push(next?.startsWith("/") ? next : "/rider");
      }}
    >
      <label className="grid gap-1 text-sm">
        <span className="font-medium">Email</span>
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
        />
      </label>
      <label className="grid gap-1 text-sm">
        <span className="font-medium">Password</span>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
        />
      </label>
      <button
        type="submit"
        className="rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white"
      >
        Log in as rider
      </button>
      <button
        type="button"
        onClick={() => {
          loginAsDemoDriver();
          router.push("/driver/offers");
        }}
        className="rounded-md border border-[var(--line)] px-5 py-2.5 text-sm font-medium"
      >
        Log in as demo driver (Jordan Hale · LIVE)
      </button>
      <p className="text-sm text-[var(--muted)]">
        No account?{" "}
        <Link href="/auth/signup" className="text-[var(--accent)] hover:underline">
          Sign up
        </Link>
      </p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <>
      <AppHeader role="rider" />
      <PageShell
        title="Account"
        subtitle="Riders pay with a card. Drivers receive payouts on a separate Connect bank account after approval."
      >
        <Suspense>
          <LoginForm />
        </Suspense>
      </PageShell>
    </>
  );
}

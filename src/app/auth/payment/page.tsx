"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AppHeader, PageShell } from "@/components/ui";
import { useSession } from "@/lib/session-store";

function PaymentForm() {
  const { user, isLoggedIn, addPaymentMethod, hasPaymentMethod } = useSession();
  const router = useRouter();
  const search = useSearchParams();
  const next = search.get("next") ?? "/rider";

  const [brand, setBrand] = useState("visa");
  const [number, setNumber] = useState("4242424242424242");
  const [exp, setExp] = useState("12/28");
  const [cvc, setCvc] = useState("123");

  if (!isLoggedIn) {
    router.replace("/auth/signup");
    return null;
  }

  if (hasPaymentMethod) {
    router.replace(next.startsWith("/") ? next : "/rider");
    return null;
  }

  return (
    <form
      className="grid max-w-sm gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const last4 = number.replace(/\s/g, "").slice(-4);
        addPaymentMethod({ brand, last4 });
        router.push(next.startsWith("/") ? next : "/rider");
      }}
    >
      <p className="text-sm text-[var(--muted)]">
        Signed in as {user?.email}. Card is for <strong>paying as a rider</strong>.
        Driver payouts use a separate bank link later (Stripe Connect).
      </p>
      <label className="grid gap-1 text-sm">
        <span className="font-medium">Card brand</span>
        <select
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
        >
          <option value="visa">Visa</option>
          <option value="mastercard">Mastercard</option>
          <option value="amex">Amex</option>
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        <span className="font-medium">Card number</span>
        <input
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
          inputMode="numeric"
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Expiry</span>
          <input
            value={exp}
            onChange={(e) => setExp(e.target.value)}
            className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">CVC</span>
          <input
            value={cvc}
            onChange={(e) => setCvc(e.target.value)}
            className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
          />
        </label>
      </div>
      <p className="text-xs text-[var(--muted)]">
        Demo only — production uses Stripe Elements; card data never hits our
        servers.
      </p>
      <button
        type="submit"
        className="rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white"
      >
        Save card & continue
      </button>
      <Link href="/rider" className="text-sm text-[var(--muted)]">
        Skip for now (booking will require a card)
      </Link>
    </form>
  );
}

export default function PaymentPage() {
  return (
    <>
      <AppHeader role="rider" />
      <PageShell
        title="Add payment method"
        subtitle="Required for riders before booking. Stripe Customer + card on file."
      >
        <Suspense>
          <PaymentForm />
        </Suspense>
      </PageShell>
    </>
  );
}

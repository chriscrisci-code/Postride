"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AppHeader, PageShell } from "@/components/ui";
import { useSession } from "@/lib/session-store";

function SignupForm() {
  const { signupRider, isLoggedIn, hasPaymentMethod } = useSession();
  const router = useRouter();
  const search = useSearchParams();
  const next = search.get("next") ?? "/auth/payment";

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");

  if (isLoggedIn && hasPaymentMethod) {
    router.replace("/rider");
    return null;
  }
  if (isLoggedIn && !hasPaymentMethod) {
    router.replace("/auth/payment");
    return null;
  }

  return (
    <form
      className="grid max-w-sm gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        signupRider({
          email,
          phone,
          displayName: name,
          password,
        });
        router.push(next.startsWith("/") ? next : "/auth/payment");
      }}
    >
      <p className="text-sm text-[var(--muted)]">
        You start as a <strong>rider</strong>. Driver tools stay locked until
        you opt in and finish verification.
      </p>
      <label className="grid gap-1 text-sm">
        <span className="font-medium">Name</span>
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
        />
      </label>
      <label className="grid gap-1 text-sm">
        <span className="font-medium">Email</span>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
        />
      </label>
      <label className="grid gap-1 text-sm">
        <span className="font-medium">Phone</span>
        <input
          type="tel"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
        />
      </label>
      <label className="grid gap-1 text-sm">
        <span className="font-medium">Password</span>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded-md border border-[var(--line)] bg-white px-3 py-2"
        />
      </label>
      <button
        type="submit"
        className="rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white"
      >
        Continue to add card
      </button>
      <p className="text-sm text-[var(--muted)]">
        Already have an account?{" "}
        <Link href="/auth/login" className="text-[var(--accent)] hover:underline">
          Log in
        </Link>
      </p>
    </form>
  );
}

export default function SignupPage() {
  return (
    <>
      <AppHeader role="public" />
      <PageShell
        title="Create rider account"
        subtitle="Next you’ll add a payment card (Stripe Customer). Becoming a driver is a separate flow later."
      >
        <Suspense>
          <SignupForm />
        </Suspense>
      </PageShell>
    </>
  );
}

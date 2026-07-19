"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NotificationBell } from "@/components/notification-bell";

type NavItem = { href: string; label: string };

/** Global top slots — always ≤5. Mode tools live in the contextual row. */
export const GLOBAL_NAV: NavItem[] = [
  { href: "/rider", label: "Rider" },
  { href: "/driver", label: "Driver" },
  { href: "/preferred", label: "Preferred" },
  { href: "/notifications", label: "Alerts" },
  { href: "/auth/login", label: "Account" },
];

export const RIDER_CONTEXT: NavItem[] = [
  { href: "/rider", label: "My rides" },
  { href: "/rider/trips", label: "Find trips" },
  { href: "/rider/rides/new", label: "Post request" },
  { href: "/rider/matches", label: "Invites" },
];

export const DRIVER_CONTEXT: NavItem[] = [
  { href: "/driver/marketplace", label: "Requests" },
  { href: "/driver/offers", label: "My trips" },
  { href: "/driver/matches", label: "Matches" },
  { href: "/driver/planner", label: "Planner" },
];

export const DRIVER_APPLICANT_CONTEXT: NavItem[] = [
  { href: "/driver/become", label: "Get started" },
  { href: "/driver/onboarding", label: "Onboarding" },
  { href: "/rider", label: "Rider home" },
];

export const ADMIN_CONTEXT: NavItem[] = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/drivers", label: "Drivers" },
  { href: "/admin/rides", label: "Rides" },
  { href: "/admin/payouts", label: "Payouts" },
];

function isModeActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function contextActive(pathname: string, href: string, siblings: NavItem[]): boolean {
  const matches = siblings.filter(
    (s) => pathname === s.href || pathname.startsWith(`${s.href}/`),
  );
  if (matches.length === 0) return false;
  const best = matches.reduce((a, b) => (a.href.length >= b.href.length ? a : b));
  return best.href === href;
}

export function AppHeader({
  role,
  contextItems,
}: {
  role: "rider" | "driver" | "admin" | "public";
  /** Section tools under the current mode — not counted in the top-5. */
  contextItems?: NavItem[];
}) {
  const pathname = usePathname();
  const primary = role === "public" ? [] : GLOBAL_NAV;

  return (
    <header className="border-b border-[var(--line)] bg-[var(--surface)]/90 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
        <Link
          href="/"
          className="shrink-0 font-[family-name:var(--font-display)] text-xl tracking-tight text-[var(--ink)]"
        >
          Postride
        </Link>
        {primary.length > 0 ? (
          <nav
            className="flex items-center gap-0.5 sm:gap-1"
            aria-label="Primary"
          >
            {primary.map((item) => {
              const active =
                item.href === "/notifications"
                  ? pathname.startsWith("/notifications")
                  : item.href === "/preferred"
                    ? pathname.startsWith("/preferred")
                    : item.href === "/auth/login"
                      ? pathname.startsWith("/auth")
                      : isModeActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded px-2.5 py-1.5 text-sm transition-colors ${
                    active
                      ? "bg-[var(--mist)] font-medium text-[var(--ink)]"
                      : "text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {item.label}
                  {item.href === "/notifications" ? (
                    <NotificationBell compact />
                  ) : null}
                </Link>
              );
            })}
          </nav>
        ) : (
          <nav className="flex items-center gap-3 text-sm text-[var(--muted)]">
            <Link href="/auth/login" className="hover:text-[var(--ink)]">
              Log in
            </Link>
            <Link
              href="/auth/signup"
              className="rounded-md bg-[var(--accent)] px-3 py-1.5 font-medium text-white"
            >
              Sign up
            </Link>
          </nav>
        )}
      </div>

      {contextItems && contextItems.length > 0 ? (
        <div className="border-t border-[var(--line)]/80 bg-white/50">
          <nav
            className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-2"
            aria-label="Section"
          >
            {contextItems.map((item) => {
              const active = contextActive(pathname, item.href, contextItems);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`shrink-0 rounded-md px-3 py-1.5 text-sm transition-colors ${
                    active
                      ? "bg-[var(--accent)] font-medium text-white"
                      : "text-[var(--muted)] hover:bg-[var(--mist)] hover:text-[var(--ink)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      ) : null}
    </header>
  );
}

export function PageShell({
  children,
  title,
  subtitle,
  action,
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--ink)] sm:text-4xl">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-2 max-w-xl text-[var(--muted)]">{subtitle}</p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

export function StatusPill({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "good" | "warn" | "bad";
}) {
  const tones = {
    neutral: "bg-[var(--mist)] text-[var(--muted)]",
    good: "bg-emerald-50 text-emerald-800",
    warn: "bg-amber-50 text-amber-900",
    bad: "bg-rose-50 text-rose-800",
  };
  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

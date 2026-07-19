"use client";

import Link from "next/link";
import { useInbox } from "@/lib/inbox-store";

/** Full link (legacy) or badge-only when nested inside an Alerts nav item. */
export function NotificationBell({
  href = "/notifications",
  compact = false,
}: {
  href?: string;
  compact?: boolean;
}) {
  const { unread } = useInbox();

  if (compact) {
    if (unread <= 0) return null;
    return (
      <span className="ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-medium text-white">
        {unread > 9 ? "9+" : unread}
      </span>
    );
  }

  return (
    <Link
      href={href}
      className="relative rounded px-2 py-1 text-sm text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
      aria-label={unread ? `${unread} unread notifications` : "Notifications"}
    >
      Alerts
      {unread > 0 ? (
        <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-medium text-white">
          {unread > 9 ? "9+" : unread}
        </span>
      ) : null}
    </Link>
  );
}

/** Demo-only viewer switch — keep off the main chrome; use on Preferred if needed. */
export function ViewerSwitch() {
  const { viewerId, setViewerId } = useInbox();
  return (
    <label className="flex items-center gap-1 text-xs text-[var(--muted)]">
      Demo as
      <select
        value={viewerId}
        onChange={(e) => setViewerId(e.target.value)}
        className="rounded border border-[var(--line)] bg-white px-1 py-0.5 text-xs text-[var(--ink)]"
      >
        <option value="driver_van">Driver</option>
        <option value="rider_demo">Rider</option>
      </select>
    </label>
  );
}

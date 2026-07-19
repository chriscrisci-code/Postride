"use client";

import Link from "next/link";
import { PageShell, StatusPill } from "@/components/ui";
import { useInbox } from "@/lib/inbox-store";

export default function NotificationsPage() {
  const {
    viewerId,
    notifications,
    markRead,
    markAllRead,
    unread,
  } = useInbox();

  const mine = notifications.filter((n) => n.userId === viewerId);

  return (
    <PageShell
      title="Notifications"
      subtitle="Listing and status changes land here. Background matches notify the driver first, then the rider."
      action={
        unread > 0 ? (
          <button
            type="button"
            onClick={() => markAllRead(viewerId)}
            className="text-sm text-[var(--accent)] hover:underline"
          >
            Mark all read
          </button>
        ) : null
      }
    >
      <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {mine.map((n) => (
          <li key={n.id} className="py-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{n.title}</p>
                  {!n.readAt ? <StatusPill tone="warn">New</StatusPill> : null}
                  {n.kind === "PREFERRED_FIRST" ? (
                    <StatusPill tone="good">Preferred</StatusPill>
                  ) : null}
                </div>
                <p className="mt-1 text-sm text-[var(--muted)]">{n.body}</p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {n.createdAt.toLocaleString()} · {n.kind}
                </p>
              </div>
              <div className="flex gap-2">
                {n.href ? (
                  <Link
                    href={n.href}
                    onClick={() => markRead(n.id)}
                    className="text-sm text-[var(--accent)] hover:underline"
                  >
                    Open
                  </Link>
                ) : null}
                {!n.readAt ? (
                  <button
                    type="button"
                    onClick={() => markRead(n.id)}
                    className="text-sm text-[var(--muted)] hover:text-[var(--ink)]"
                  >
                    Read
                  </button>
                ) : null}
              </div>
            </div>
          </li>
        ))}
        {mine.length === 0 ? (
          <li className="py-10 text-center text-sm text-[var(--muted)]">
            No notifications yet.
          </li>
        ) : null}
      </ul>
    </PageShell>
  );
}

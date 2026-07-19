"use client";

import { PageShell, StatusPill } from "@/components/ui";
import { ViewerSwitch } from "@/components/notification-bell";
import { DEMO_LIVE_DRIVER } from "@/lib/demo-driver";
import {
  DEMO_DRIVER_ID,
  DEMO_RIDER_ID,
  useInbox,
} from "@/lib/inbox-store";
import { hasFavorited, isMutualFavorite } from "@/lib/preferred";

const DIRECTORY = [
  {
    id: DEMO_DRIVER_ID,
    label: DEMO_LIVE_DRIVER.displayName,
    role: "Driver",
    blurb: `${DEMO_LIVE_DRIVER.vehicleSummary} · Downtown ↔ Airport`,
  },
  {
    id: DEMO_RIDER_ID,
    label: "Demo rider",
    role: "Rider",
    blurb: "Often flies Tue/Thu mornings",
  },
];

export default function PreferredPage() {
  const { viewerId, favorites, toggleFavorite, isMutualWith } = useInbox();

  return (
    <PageShell
      title="Preferred people"
      subtitle="Favorite someone after a good trip. When both sides favorite each other, they’re preferred — notify-first on matches, and identities can reveal. Never auto-assigned."
      action={<ViewerSwitch />}
    >
      <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {DIRECTORY.filter((p) => p.id !== viewerId).map((person) => {
          const iFavorited = hasFavorited(favorites, viewerId, person.id);
          const mutual = isMutualFavorite(favorites, viewerId, person.id);
          return (
            <li
              key={person.id}
              className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">
                    {mutual ? person.label : `${person.role} · anonymous`}
                  </p>
                  {mutual ? (
                    <StatusPill tone="good">Preferred (mutual)</StatusPill>
                  ) : iFavorited ? (
                    <StatusPill tone="warn">You favorited</StatusPill>
                  ) : null}
                </div>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {mutual
                    ? person.blurb
                    : "Name hidden until mutual favorite."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleFavorite(person.id)}
                className={`rounded-md px-4 py-2 text-sm font-medium ${
                  iFavorited
                    ? "border border-[var(--line)] bg-white"
                    : "bg-[var(--accent)] text-white"
                }`}
              >
                {iFavorited ? "Remove favorite" : "Favorite"}
              </button>
            </li>
          );
        })}
      </ul>

      <p className="mt-8 text-sm text-[var(--muted)]">
        Demo tip: rider ↔ airport driver are already mutual preferred, so airport
        match proposals are tagged Preferred first.
      </p>
      <p className="mt-2 text-xs text-[var(--muted)]">
        Viewing as {viewerId === DEMO_DRIVER_ID ? "driver" : "rider"} — use the
        demo switch above.
      </p>
    </PageShell>
  );
}

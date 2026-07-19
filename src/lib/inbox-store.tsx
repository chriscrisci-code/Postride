"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  buildMatchProposals,
  type MatchProposal,
  type RideRequestSnapshot,
} from "@/lib/matching";
import type { AppNotification, NotificationKind } from "@/lib/notifications";
import { unreadCount } from "@/lib/notifications";
import {
  hasFavorited,
  isMutualFavorite,
  type FavoriteEdge,
} from "@/lib/preferred";
import { useOffers } from "@/lib/offer-store";

export const DEMO_RIDER_ID = "rider_demo";
export const DEMO_DRIVER_ID = "driver_van";

type InboxContextValue = {
  viewerId: string;
  setViewerId: (id: string) => void;
  notifications: AppNotification[];
  matches: MatchProposal[];
  favorites: FavoriteEdge[];
  unread: number;
  notify: (input: {
    userId: string;
    kind: NotificationKind;
    title: string;
    body: string;
    href?: string;
    meta?: AppNotification["meta"];
  }) => void;
  markRead: (id: string) => void;
  markAllRead: (userId: string) => void;
  postRideRequest: (request: RideRequestSnapshot) => {
    matchesCreated: number;
  };
  driverRespondToMatch: (
    matchId: string,
    accept: boolean,
  ) => { ok: true } | { ok: false; reason: string };
  riderRespondToMatch: (
    matchId: string,
    accept: boolean,
  ) => { ok: true } | { ok: false; reason: string };
  toggleFavorite: (toUserId: string) => void;
  isMutualWith: (otherId: string) => boolean;
  pendingDriverMatches: MatchProposal[];
  pendingRiderInvites: MatchProposal[];
};

const InboxContext = createContext<InboxContextValue | null>(null);

const SEED_FAVORITES: FavoriteEdge[] = [
  {
    fromUserId: DEMO_RIDER_ID,
    toUserId: DEMO_DRIVER_ID,
    createdAt: new Date("2026-07-10"),
    preferenceTag: "airport",
  },
  {
    fromUserId: DEMO_DRIVER_ID,
    toUserId: DEMO_RIDER_ID,
    createdAt: new Date("2026-07-11"),
    preferenceTag: "airport",
  },
];

const SEED_NOTIFICATIONS: AppNotification[] = [
  {
    id: "n_seed_1",
    userId: DEMO_DRIVER_ID,
    kind: "OFFER_POSTED",
    title: "Trip offer live",
    body: "Downtown → Airport · Jul 22 5:40 AM is open for seats.",
    href: "/driver/offers/offer_airport_out",
    readAt: null,
    createdAt: new Date("2026-07-19T08:00:00"),
  },
];

export function InboxProvider({ children }: { children: ReactNode }) {
  const { offers } = useOffers();
  const [viewerId, setViewerId] = useState(DEMO_DRIVER_ID);
  const [notifications, setNotifications] =
    useState<AppNotification[]>(SEED_NOTIFICATIONS);
  const [matches, setMatches] = useState<MatchProposal[]>([]);
  const [favorites, setFavorites] = useState<FavoriteEdge[]>(SEED_FAVORITES);

  const notify: InboxContextValue["notify"] = useCallback((input) => {
    const n: AppNotification = {
      id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId: input.userId,
      kind: input.kind,
      title: input.title,
      body: input.body,
      href: input.href,
      readAt: null,
      createdAt: new Date(),
      meta: input.meta,
    };
    setNotifications((prev) => [n, ...prev]);
  }, []);

  const markRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, readAt: new Date() } : n)),
    );
  }, []);

  const markAllRead = useCallback((userId: string) => {
    setNotifications((prev) =>
      prev.map((n) =>
        n.userId === userId && !n.readAt ? { ...n, readAt: new Date() } : n,
      ),
    );
  }, []);

  const postRideRequest: InboxContextValue["postRideRequest"] = useCallback(
    (request) => {
      notify({
        userId: request.riderId,
        kind: "RIDE_POSTED",
        title: "Ride request posted",
        body: `${request.pickupAreaLabel} → ${request.destinationAreaLabel} is live on the marketplace.`,
        href: "/rider",
      });

      // Background match (sync demo of async job)
      const proposals = buildMatchProposals(request, offers, favorites);
      if (proposals.length === 0) {
        return { matchesCreated: 0 };
      }

      setMatches((prev) => [...proposals, ...prev]);

      for (const p of proposals) {
        notify({
          userId: p.driverId,
          kind: p.isPreferred
            ? "PREFERRED_FIRST"
            : "MATCH_PROPOSED_TO_DRIVER",
          title: p.isPreferred
            ? "Preferred rider match"
            : "Possible shared ride",
          body: `${p.requestSummary} may fit your ${p.offerSummary}. ${p.reason}`,
          href: "/driver/matches",
          meta: { matchId: p.id, preferred: p.isPreferred },
        });
      }

      return { matchesCreated: proposals.length };
    },
    [offers, favorites, notify],
  );

  const driverRespondToMatch: InboxContextValue["driverRespondToMatch"] =
    useCallback(
      (matchId, accept) => {
        const match = matches.find((m) => m.id === matchId);
        if (!match) return { ok: false as const, reason: "Match not found." };
        if (match.status !== "PENDING_DRIVER") {
          return { ok: false as const, reason: "Already responded." };
        }

        if (!accept) {
          setMatches((prev) =>
            prev.map((m) =>
              m.id === matchId
                ? { ...m, status: "DECLINED_BY_DRIVER" as const }
                : m,
            ),
          );
          notify({
            userId: match.riderId,
            kind: "MATCH_DECLINED",
            title: "Share not available",
            body: `A driver declined a possible share for ${match.requestSummary}. Your request stays on the marketplace.`,
            href: "/rider",
          });
          return { ok: true as const };
        }

        setMatches((prev) =>
          prev.map((m) =>
            m.id === matchId
              ? { ...m, status: "PENDING_RIDER" as const }
              : m,
          ),
        );
        notify({
          userId: match.riderId,
          kind: "MATCH_INVITE_TO_RIDER",
          title: match.isPreferred
            ? "Preferred driver has a seat"
            : "Shared trip available",
          body: `A driver accepted sharing ${match.offerSummary} with your request. ${match.reason}`,
          href: "/rider/matches",
          meta: { matchId: match.id },
        });
        notify({
          userId: match.driverId,
          kind: "STATUS_CHANGED",
          title: "Waiting on rider",
          body: `Invite sent for ${match.requestSummary}.`,
          href: "/driver/matches",
        });
        return { ok: true as const };
      },
      [matches, notify],
    );

  const riderRespondToMatch: InboxContextValue["riderRespondToMatch"] =
    useCallback(
      (matchId, accept) => {
        const match = matches.find((m) => m.id === matchId);
        if (!match) return { ok: false as const, reason: "Match not found." };
        if (match.status !== "PENDING_RIDER") {
          return { ok: false as const, reason: "Not awaiting your reply." };
        }

        if (!accept) {
          setMatches((prev) =>
            prev.map((m) =>
              m.id === matchId
                ? { ...m, status: "DECLINED_BY_RIDER" as const }
                : m,
            ),
          );
          notify({
            userId: match.driverId,
            kind: "MATCH_DECLINED",
            title: "Rider declined share",
            body: `${match.requestSummary} stayed on their own listing.`,
            href: "/driver/matches",
          });
          return { ok: true as const };
        }

        setMatches((prev) =>
          prev.map((m) =>
            m.id === matchId ? { ...m, status: "ACCEPTED" as const } : m,
          ),
        );
        notify({
          userId: match.riderId,
          kind: "MATCH_ACCEPTED",
          title: "Shared ride confirmed",
          body: `You’re linked with ${match.offerSummary}. Choose meet at departure or pick me up on the trip.`,
          href: `/rider/trips/${match.rideOfferId}`,
        });
        notify({
          userId: match.driverId,
          kind: "MATCH_ACCEPTED",
          title: "Rider joined your trip",
          body: `${match.requestSummary} accepted. Add them to today’s plan / offer stops.`,
          href: `/driver/offers/${match.rideOfferId}`,
        });
        return { ok: true as const };
      },
      [matches, notify],
    );

  const toggleFavorite = useCallback(
    (toUserId: string) => {
      setFavorites((prev) => {
        if (hasFavorited(prev, viewerId, toUserId)) {
          return prev.filter(
            (e) => !(e.fromUserId === viewerId && e.toUserId === toUserId),
          );
        }
        return [
          ...prev,
          { fromUserId: viewerId, toUserId, createdAt: new Date() },
        ];
      });
    },
    [viewerId],
  );

  const isMutualWith = useCallback(
    (otherId: string) => isMutualFavorite(favorites, viewerId, otherId),
    [favorites, viewerId],
  );

  const pendingDriverMatches = useMemo(
    () =>
      matches.filter(
        (m) => m.status === "PENDING_DRIVER" && m.driverId === viewerId,
      ),
    [matches, viewerId],
  );

  const pendingRiderInvites = useMemo(
    () =>
      matches.filter(
        (m) => m.status === "PENDING_RIDER" && m.riderId === viewerId,
      ),
    [matches, viewerId],
  );

  const unread = useMemo(
    () => unreadCount(notifications, viewerId),
    [notifications, viewerId],
  );

  const value = useMemo(
    () => ({
      viewerId,
      setViewerId,
      notifications,
      matches,
      favorites,
      unread,
      notify,
      markRead,
      markAllRead,
      postRideRequest,
      driverRespondToMatch,
      riderRespondToMatch,
      toggleFavorite,
      isMutualWith,
      pendingDriverMatches,
      pendingRiderInvites,
    }),
    [
      viewerId,
      notifications,
      matches,
      favorites,
      unread,
      notify,
      markRead,
      markAllRead,
      postRideRequest,
      driverRespondToMatch,
      riderRespondToMatch,
      toggleFavorite,
      isMutualWith,
      pendingDriverMatches,
      pendingRiderInvites,
    ],
  );

  return (
    <InboxContext.Provider value={value}>{children}</InboxContext.Provider>
  );
}

export function useInbox() {
  const ctx = useContext(InboxContext);
  if (!ctx) throw new Error("useInbox must be used within InboxProvider");
  return ctx;
}

/**
 * In-app notifications for listing and status events.
 * Push/SMS come later — same event kinds feed every channel.
 */

export type NotificationKind =
  | "RIDE_POSTED"
  | "OFFER_POSTED"
  | "SEAT_CLAIMED"
  | "STATUS_CHANGED"
  | "MATCH_PROPOSED_TO_DRIVER"
  | "MATCH_INVITE_TO_RIDER"
  | "MATCH_ACCEPTED"
  | "MATCH_DECLINED"
  | "MATCH_EXPIRED"
  | "PREFERRED_FIRST"
  | "PLANNER_LEG_REMOVED"
  | "GENERIC";

export type AppNotification = {
  id: string;
  userId: string;
  kind: NotificationKind;
  title: string;
  body: string;
  href?: string;
  readAt: Date | null;
  createdAt: Date;
  meta?: Record<string, string | number | boolean | null>;
};

export function unreadCount(notifications: AppNotification[], userId: string): number {
  return notifications.filter((n) => n.userId === userId && !n.readAt).length;
}

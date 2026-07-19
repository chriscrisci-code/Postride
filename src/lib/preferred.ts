/**
 * Preferred drivers / riders — built on mutual favorites.
 * Preferred only changes notify-first order, never forced assignment.
 */

export type FavoriteEdge = {
  fromUserId: string;
  toUserId: string;
  createdAt: Date;
  /** Soft label after mutual: e.g. "airport" */
  preferenceTag?: string | null;
};

export function hasFavorited(
  edges: FavoriteEdge[],
  fromUserId: string,
  toUserId: string,
): boolean {
  return edges.some((e) => e.fromUserId === fromUserId && e.toUserId === toUserId);
}

export function isMutualFavorite(
  edges: FavoriteEdge[],
  a: string,
  b: string,
): boolean {
  return hasFavorited(edges, a, b) && hasFavorited(edges, b, a);
}

/** Preferred = mutual favorite (identity may also reveal). */
export function isPreferredPair(
  edges: FavoriteEdge[],
  a: string,
  b: string,
): boolean {
  return isMutualFavorite(edges, a, b);
}

/**
 * Sort match candidates: preferred first, then everyone else.
 * Does not drop non-preferred — only reorders notify priority.
 */
export function sortByPreferredFirst<T extends { driverId: string; isPreferred?: boolean }>(
  items: T[],
): T[] {
  return [...items].sort((a, b) => {
    const ap = a.isPreferred ? 0 : 1;
    const bp = b.isPreferred ? 0 : 1;
    return ap - bp;
  });
}

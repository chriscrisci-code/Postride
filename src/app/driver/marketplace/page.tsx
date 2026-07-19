"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PageShell, StatusPill } from "@/components/ui";
import { DEMO_MARKETPLACE_RIDES, DEMO_PLAN_DATE } from "@/lib/demo-data";
import { formatCents } from "@/lib/fare";
import {
  applyMarketplaceFilters,
  distanceMiles,
  filterByDroppedRidePreference,
  isWithinSearchCoverage,
  sortMarketplaceRides,
  type LatLng,
  type MarketplaceSortField,
  type SearchAreaPolygon,
} from "@/lib/marketplace";
import { usePlanner } from "@/lib/planner-store";
import type { PlannerRideSnapshot } from "@/lib/trip-planner";
import { isSameLocalDay } from "@/lib/trip-planner";

const MarketplaceSearchMap = dynamic(
  () =>
    import("@/components/marketplace-search-map").then(
      (m) => m.MarketplaceSearchMap,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center bg-[var(--mist)] text-sm text-[var(--muted)]">
        Loading map…
      </div>
    ),
  },
);

const SORT_OPTIONS: { value: MarketplaceSortField; label: string }[] = [
  { value: "PICKUP_TIME", label: "Pickup time" },
  { value: "ESTIMATED_FARE", label: "Estimated fare" },
  { value: "DISTANCE_TO_PICKUP", label: "Distance to pickup" },
  { value: "RIDE_DISTANCE", label: "Ride distance" },
  { value: "DESTINATION", label: "Destination" },
  { value: "DATE_POSTED", label: "Date posted" },
  { value: "RIDER_RATING", label: "Rider rating" },
];

const CENTER_PRESETS: Record<string, LatLng> = {
  CURRENT_LOCATION: { lat: 41.8781, lng: -87.6298 },
  HOME: { lat: 41.885, lng: -87.645 },
  WORK: { lat: 41.8807, lng: -87.624 },
};

type DroppedNotice = {
  rideId: string;
  pickupAreaLabel: string;
  destinationAreaLabel: string;
  fareCents: number;
  droppedAt: Date;
};

export default function MarketplacePage() {
  const { addRide, legs, rideStatuses, getRideSnapshot } = usePlanner();
  const [radius, setRadius] = useState(8);
  const [centerType, setCenterType] = useState<
    "CURRENT_LOCATION" | "HOME" | "WORK" | "DROPPED_PIN"
  >("CURRENT_LOCATION");
  const [droppedPin, setDroppedPin] = useState<LatLng>(
    CENTER_PRESETS.CURRENT_LOCATION,
  );
  const [includeRadiusCircle, setIncludeRadiusCircle] = useState(true);
  const [customAreas, setCustomAreas] = useState<SearchAreaPolygon[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [draftVertices, setDraftVertices] = useState<LatLng[]>([]);
  const [sort, setSort] = useState<MarketplaceSortField>("PICKUP_TIME");
  const [minFare, setMinFare] = useState("");
  const [destQuery, setDestQuery] = useState("");
  const [acceptDroppedRides, setAcceptDroppedRides] = useState(false);
  const [droppedNotice, setDroppedNotice] = useState<DroppedNotice | null>(null);
  const [dismissedDropIds, setDismissedDropIds] = useState<string[]>([]);
  const [plannerMsg, setPlannerMsg] = useState<string | null>(null);

  const center: LatLng =
    centerType === "DROPPED_PIN" ? droppedPin : CENTER_PRESETS[centerType];

  const plannedIds = useMemo(
    () =>
      new Set(
        legs
          .filter((l) => l.status !== "REMOVED" && l.status !== "UNAVAILABLE")
          .map((l) => l.ridePostId),
      ),
    [legs],
  );

  const rides = useMemo(() => {
    const openRides = DEMO_MARKETPLACE_RIDES.filter(
      (r) => (rideStatuses[r.id] ?? r.status) === "OPEN",
    );

    const withDistance = openRides.map((r) => ({
      ...r,
      distanceToPickupMiles: distanceMiles(
        center.lat,
        center.lng,
        r.pickupLat,
        r.pickupLng,
      ),
    }));

    const inCoverage = withDistance.filter((r) =>
      isWithinSearchCoverage(
        { lat: r.pickupLat, lng: r.pickupLng },
        center,
        radius,
        customAreas,
        includeRadiusCircle,
      ),
    );

    const filtered = applyMarketplaceFilters(inCoverage, {
      minFareCents: minFare ? Math.round(parseFloat(minFare) * 100) : undefined,
      destinationAreaQuery: destQuery || undefined,
    });

    const byDropPref = filterByDroppedRidePreference(
      filtered,
      acceptDroppedRides,
    );

    return sortMarketplaceRides(byDropPref, sort, true);
  }, [
    center,
    radius,
    customAreas,
    includeRadiusCircle,
    sort,
    minFare,
    destQuery,
    acceptDroppedRides,
    rideStatuses,
  ]);

  function handleAddToPlanner(rideId: string) {
    const snap = getRideSnapshot(rideId);
    if (!snap) {
      setPlannerMsg("Ride not found.");
      return;
    }
    const result = addRide(snap as PlannerRideSnapshot);
    if (!result.ok) {
      setPlannerMsg(result.reason);
      return;
    }
    setPlannerMsg("Added to trip planner.");
  }

  // Notify when Accept Dropped Rides is on and a dropped ride is in coverage
  useEffect(() => {
    if (!acceptDroppedRides) {
      setDroppedNotice(null);
      return;
    }
    const dropped = rides.find(
      (r) => r.wasDropped && !dismissedDropIds.includes(r.id),
    );
    if (dropped) {
      setDroppedNotice({
        rideId: dropped.id,
        pickupAreaLabel: dropped.pickupAreaLabel,
        destinationAreaLabel: dropped.destinationAreaLabel,
        fareCents: dropped.estimatedFareCents,
        droppedAt: dropped.droppedAt ?? new Date(),
      });
    } else {
      setDroppedNotice(null);
    }
  }, [acceptDroppedRides, rides, dismissedDropIds]);

  const handleMapClick = useCallback(
    (point: LatLng) => {
      if (drawing) {
        setDraftVertices((prev) => [...prev, point]);
        return;
      }
      if (centerType === "DROPPED_PIN") {
        setDroppedPin(point);
      }
    },
    [drawing, centerType],
  );

  function startAddArea() {
    setDrawing(true);
    setDraftVertices([]);
  }

  function finishArea() {
    if (draftVertices.length < 3) return;
    const area: SearchAreaPolygon = {
      id: `area_${Date.now()}`,
      name: `Area ${customAreas.length + 1}`,
      vertices: draftVertices,
    };
    setCustomAreas((prev) => [...prev, area]);
    setDraftVertices([]);
    setDrawing(false);
  }

  function cancelDrawing() {
    setDraftVertices([]);
    setDrawing(false);
  }

  function removeArea(id: string) {
    setCustomAreas((prev) => prev.filter((a) => a.id !== id));
  }

  return (
    <PageShell
      title="Ride marketplace"
      subtitle="You are never dispatched. Set coverage on the map — circle, custom areas, or both — then choose a ride. Add rides to your trip planner to chain them."
      action={
        <Link
          href="/driver/planner"
          className="rounded-md border border-[var(--line)] bg-white px-4 py-2.5 text-sm hover:border-[var(--accent)]"
        >
          Trip planner{plannedIds.size > 0 ? ` (${plannedIds.size})` : ""}
        </Link>
      }
    >
      {plannerMsg ? (
        <p className="mb-4 text-sm text-[var(--accent)]">{plannerMsg}</p>
      ) : null}

      {droppedNotice ? (
        <div
          role="status"
          className="mb-6 flex flex-col gap-3 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <p className="text-sm font-medium text-amber-950">
              Dropped ride available
            </p>
            <p className="mt-0.5 text-sm text-amber-900/80">
              Another driver released {droppedNotice.pickupAreaLabel} →{" "}
              {droppedNotice.destinationAreaLabel} ({formatCents(droppedNotice.fareCents)}).
              It&apos;s back on the marketplace.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setDismissedDropIds((ids) => [...ids, droppedNotice.rideId])
            }
            className="shrink-0 rounded-md border border-amber-300 bg-white px-3 py-1.5 text-sm text-amber-950"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      <div className="mb-6 overflow-hidden rounded-md border border-[var(--line)] bg-white/80">
        <div className="flex flex-col gap-3 border-b border-[var(--line)] px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-sm">
              <span className="text-[var(--muted)]">Center</span>
              <select
                value={centerType}
                onChange={(e) =>
                  setCenterType(
                    e.target.value as typeof centerType,
                  )
                }
                className="rounded-md border border-[var(--line)] bg-white px-2 py-1.5"
              >
                <option value="CURRENT_LOCATION">Current location</option>
                <option value="HOME">Home</option>
                <option value="WORK">Work</option>
                <option value="DROPPED_PIN">Dropped pin</option>
              </select>
            </label>
            {centerType === "DROPPED_PIN" && !drawing ? (
              <span className="text-xs text-[var(--muted)]">
                Tap the map to place your pin
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!drawing ? (
              <button
                type="button"
                onClick={startAddArea}
                className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white hover:bg-[var(--accent-deep)]"
              >
                Add area
              </button>
            ) : (
              <>
                <span className="text-xs text-[var(--warm)]">
                  Click map to add points ({draftVertices.length}) — need 3+
                </span>
                <button
                  type="button"
                  onClick={finishArea}
                  disabled={draftVertices.length < 3}
                  className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white disabled:opacity-40"
                >
                  Finish area
                </button>
                <button
                  type="button"
                  onClick={cancelDrawing}
                  className="rounded-md border border-[var(--line)] px-3 py-1.5 text-sm"
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        </div>

        <div className="h-[320px] sm:h-[420px]">
          <MarketplaceSearchMap
            center={center}
            radiusMiles={radius}
            includeRadiusCircle={includeRadiusCircle}
            customAreas={customAreas}
            draftVertices={draftVertices}
            drawing={drawing}
            onMapClick={handleMapClick}
            rideMarkers={rides.map((r) => ({
              id: r.id,
              lat: r.pickupLat,
              lng: r.pickupLng,
              wasDropped: r.wasDropped,
            }))}
          />
        </div>

        <div className="grid gap-3 border-t border-[var(--line)] px-4 py-3 sm:grid-cols-2">
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={includeRadiusCircle}
              onChange={(e) => setIncludeRadiusCircle(e.target.checked)}
              className="size-4 accent-[var(--accent)]"
            />
            <span>
              Include radius circle
              {includeRadiusCircle ? ` (${radius} mi)` : ""}
            </span>
          </label>
          {includeRadiusCircle ? (
            <label className="grid gap-1 text-sm">
              <span className="text-[var(--muted)]">Radius ({radius} mi)</span>
              <input
                type="range"
                min={1}
                max={30}
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
              />
            </label>
          ) : (
            <p className="text-sm text-[var(--muted)]">
              Coverage is custom areas only — add polygons for a non-circular
              footprint.
            </p>
          )}
        </div>

        {customAreas.length > 0 ? (
          <ul className="flex flex-wrap gap-2 border-t border-[var(--line)] px-4 py-3">
            {customAreas.map((area) => (
              <li
                key={area.id}
                className="flex items-center gap-2 rounded-md bg-[var(--mist)] px-2 py-1 text-sm"
              >
                <span>{area.name ?? "Area"}</span>
                <span className="text-xs text-[var(--muted)]">
                  {area.vertices.length} pts
                </span>
                <button
                  type="button"
                  onClick={() => removeArea(area.id)}
                  className="text-xs text-[var(--muted)] hover:text-rose-700"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="mb-8 grid gap-4 rounded-md border border-[var(--line)] bg-white/80 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex items-start gap-3 sm:col-span-2 lg:col-span-4">
          <button
            type="button"
            role="switch"
            aria-checked={acceptDroppedRides}
            onClick={() => setAcceptDroppedRides((v) => !v)}
            className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors ${
              acceptDroppedRides ? "bg-[var(--accent)]" : "bg-[var(--line)]"
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 size-6 rounded-full bg-white shadow transition-transform ${
                acceptDroppedRides ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
          <span>
            <span className="block text-sm font-medium text-[var(--ink)]">
              Accept dropped rides
            </span>
            <span className="mt-0.5 block text-xs text-[var(--muted)]">
              Get notified when another driver drops an accepted ride back onto
              the marketplace within your coverage.
            </span>
          </span>
        </label>

        <label className="grid gap-1 text-sm">
          <span className="text-[var(--muted)]">Sort by</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as MarketplaceSortField)}
            className="rounded-md border border-[var(--line)] bg-white px-2 py-2"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-[var(--muted)]">Min fare ($)</span>
          <input
            value={minFare}
            onChange={(e) => setMinFare(e.target.value)}
            placeholder="0"
            className="rounded-md border border-[var(--line)] bg-white px-2 py-2"
          />
        </label>
        <label className="grid gap-1 text-sm sm:col-span-2">
          <span className="text-[var(--muted)]">Destination area filter</span>
          <input
            value={destQuery}
            onChange={(e) => setDestQuery(e.target.value)}
            placeholder="e.g. Airport, Evanston"
            className="rounded-md border border-[var(--line)] bg-white px-2 py-2"
          />
        </label>
      </div>

      <p className="mb-4 text-sm text-[var(--muted)]">
        {rides.length} matching ride{rides.length === 1 ? "" : "s"} · rider
        identities hidden
        {customAreas.length > 0
          ? ` · ${customAreas.length} custom area${customAreas.length === 1 ? "" : "s"}`
          : ""}
        {acceptDroppedRides ? " · dropped rides on" : ""}
      </p>

      <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {rides.map((ride) => (
          <li
            key={ride.id}
            className="flex flex-col gap-4 py-5 lg:flex-row lg:items-center lg:justify-between"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">
                  {ride.pickupAreaLabel} → {ride.destinationAreaLabel}
                </p>
                <StatusPill>Anonymous rider</StatusPill>
                {ride.wasDropped ? (
                  <StatusPill tone="warn">Dropped by driver</StatusPill>
                ) : null}
              </div>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {ride.desiredPickupAt.toLocaleString()} · ±
                {ride.flexibleWindowMins} min · {ride.passengerCount} pax ·{" "}
                {ride.estimatedDistanceMiles.toFixed(1)} mi trip ·{" "}
                {ride.distanceToPickupMiles.toFixed(1)} mi to pickup
              </p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Rider ★ {ride.riderRatingAvg.toFixed(1)} ·{" "}
                {ride.riderCompletedRides} completed
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <p className="font-[family-name:var(--font-display)] text-2xl">
                {formatCents(ride.estimatedFareCents)}
              </p>
              {plannedIds.has(ride.id) ? (
                <StatusPill tone="good">In planner</StatusPill>
              ) : (
                <button
                  type="button"
                  onClick={() => handleAddToPlanner(ride.id)}
                  disabled={!isSameLocalDay(ride.desiredPickupAt, DEMO_PLAN_DATE)}
                  title={
                    isSameLocalDay(ride.desiredPickupAt, DEMO_PLAN_DATE)
                      ? "Add to same-day trip planner"
                      : "Plans are same-day only (demo plan: Jul 21)"
                  }
                  className="rounded-md border border-[var(--line)] px-3 py-2 text-sm hover:border-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Add to planner
                </button>
              )}
              <button
                type="button"
                className="rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-deep)]"
              >
                Accept
              </button>
            </div>
          </li>
        ))}
        {rides.length === 0 ? (
          <li className="py-10 text-center text-sm text-[var(--muted)]">
            No rides in your coverage. Widen the radius or add an area.
          </li>
        ) : null}
      </ul>
    </PageShell>
  );
}

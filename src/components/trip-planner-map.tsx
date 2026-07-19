"use client";

import { useEffect, useMemo } from "react";
import {
  CircleMarker,
  MapContainer,
  Polyline,
  TileLayer,
  Tooltip,
  useMap,
} from "react-leaflet";
import type { LatLng } from "@/lib/marketplace";
import "leaflet/dist/leaflet.css";

function FitBounds({ points }: { points: LatLng[] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 12);
      return;
    }
    const bounds = points.map((p) => [p.lat, p.lng] as [number, number]);
    map.fitBounds(bounds, { padding: [40, 40] });
  }, [map, points]);
  return null;
}

export type TripPlannerMapProps = {
  pickups: (LatLng & { label: string; sequence: number; id: string })[];
  dropoffs: (LatLng & { label: string; sequence: number; id: string })[];
  path: LatLng[];
};

export function TripPlannerMap({
  pickups,
  dropoffs,
  path,
}: TripPlannerMapProps) {
  const allPoints = useMemo(
    () => [...pickups, ...dropoffs],
    [pickups, dropoffs],
  );
  const center = allPoints[0] ?? { lat: 41.88, lng: -87.63 };

  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={11}
      className="h-full w-full rounded-md"
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds points={allPoints} />

      {path.length >= 2 ? (
        <Polyline
          positions={path.map((p) => [p.lat, p.lng] as [number, number])}
          pathOptions={{ color: "#1f7a62", weight: 3, opacity: 0.75 }}
        />
      ) : null}

      {pickups.map((p) => (
        <CircleMarker
          key={`p-${p.id}`}
          center={[p.lat, p.lng]}
          radius={10}
          pathOptions={{
            color: "#145544",
            fillColor: "#1f7a62",
            fillOpacity: 1,
            weight: 2,
          }}
        >
          <Tooltip permanent direction="top" offset={[0, -8]}>
            {p.sequence} · Pickup · {p.label}
          </Tooltip>
        </CircleMarker>
      ))}

      {dropoffs.map((p) => (
        <CircleMarker
          key={`d-${p.id}`}
          center={[p.lat, p.lng]}
          radius={8}
          pathOptions={{
            color: "#14212b",
            fillColor: "#5a6b76",
            fillOpacity: 1,
            weight: 2,
          }}
        >
          <Tooltip direction="bottom" offset={[0, 8]}>
            {p.sequence} · Dropoff · {p.label}
          </Tooltip>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}

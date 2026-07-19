"use client";

import { useEffect, useMemo } from "react";
import {
  Circle,
  MapContainer,
  Marker,
  Polygon,
  Polyline,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import type { LatLng, SearchAreaPolygon } from "@/lib/marketplace";
import "leaflet/dist/leaflet.css";

const pinIcon = L.divIcon({
  className: "",
  html: `<span style="display:block;width:14px;height:14px;border-radius:50%;background:#1f7a62;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35)"></span>`,
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

const draftVertexIcon = L.divIcon({
  className: "",
  html: `<span style="display:block;width:10px;height:10px;border-radius:50%;background:#b45309;border:2px solid #fff"></span>`,
  iconSize: [10, 10],
  iconAnchor: [5, 5],
});

function MapViewSync({ center }: { center: LatLng }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng], map.getZoom(), { animate: true });
  }, [center.lat, center.lng, map]);
  return null;
}

function MapClickHandler({
  drawing,
  onMapClick,
}: {
  drawing: boolean;
  onMapClick: (point: LatLng) => void;
}) {
  useMapEvents({
    click(e) {
      onMapClick({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  // Hint cursor while drawing
  useEffect(() => {
    const el = document.querySelector(".leaflet-container") as HTMLElement | null;
    if (el) el.style.cursor = drawing ? "crosshair" : "";
    return () => {
      if (el) el.style.cursor = "";
    };
  }, [drawing]);
  return null;
}

export type MarketplaceSearchMapProps = {
  center: LatLng;
  radiusMiles: number;
  includeRadiusCircle: boolean;
  customAreas: SearchAreaPolygon[];
  draftVertices: LatLng[];
  drawing: boolean;
  onMapClick: (point: LatLng) => void;
  rideMarkers?: { id: string; lat: number; lng: number; wasDropped?: boolean }[];
};

export function MarketplaceSearchMap({
  center,
  radiusMiles,
  includeRadiusCircle,
  customAreas,
  draftVertices,
  drawing,
  onMapClick,
  rideMarkers = [],
}: MarketplaceSearchMapProps) {
  const radiusMeters = radiusMiles * 1609.34;

  const draftPositions = useMemo(
    () => draftVertices.map((v) => [v.lat, v.lng] as [number, number]),
    [draftVertices],
  );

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
      <MapViewSync center={center} />
      <MapClickHandler drawing={drawing} onMapClick={onMapClick} />

      <Marker position={[center.lat, center.lng]} icon={pinIcon} />

      {includeRadiusCircle ? (
        <Circle
          center={[center.lat, center.lng]}
          radius={radiusMeters}
          pathOptions={{
            color: "#1f7a62",
            fillColor: "#1f7a62",
            fillOpacity: 0.12,
            weight: 2,
          }}
        />
      ) : null}

      {customAreas.map((area) => (
        <Polygon
          key={area.id}
          positions={area.vertices.map((v) => [v.lat, v.lng] as [number, number])}
          pathOptions={{
            color: "#145544",
            fillColor: "#2d8a6a",
            fillOpacity: 0.22,
            weight: 2,
          }}
        />
      ))}

      {draftPositions.length > 0 ? (
        <>
          <Polyline
            positions={draftPositions}
            pathOptions={{ color: "#b45309", dashArray: "6 6", weight: 2 }}
          />
          {draftVertices.map((v, i) => (
            <Marker
              key={`draft-${i}`}
              position={[v.lat, v.lng]}
              icon={draftVertexIcon}
            />
          ))}
        </>
      ) : null}

      {rideMarkers.map((ride) => (
        <Circle
          key={ride.id}
          center={[ride.lat, ride.lng]}
          radius={120}
          pathOptions={{
            color: ride.wasDropped ? "#b45309" : "#14212b",
            fillColor: ride.wasDropped ? "#b45309" : "#14212b",
            fillOpacity: 0.85,
            weight: 1,
          }}
        />
      ))}
    </MapContainer>
  );
}

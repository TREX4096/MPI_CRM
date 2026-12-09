"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

export interface MapFeature {
  id: string;
  label: string;
  geojson: unknown;
  verificationStatus: string;
}

const STATUS_COLOR: Record<string, string> = {
  verified: "#16a34a",
  pending_review: "#d97706",
  discrepancy_found: "#dc2626",
  rejected: "#6b7280",
};

/**
 * Plain Leaflet (not react-leaflet) so this file stays a single client-only
 * module: Leaflet touches `window` at import time, so it must never load
 * during SSR. Rendered via next/dynamic with ssr: false.
 */
export function LeafletMap({ features, center }: { features: MapFeature[]; center: [number, number] }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let map: import("leaflet").Map | undefined;
    let cancelled = false;

    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      map = L.map(containerRef.current).setView(center, 13);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      for (const feature of features) {
        try {
          const layer = L.geoJSON(feature.geojson as never, {
            style: {
              color: STATUS_COLOR[feature.verificationStatus] ?? "#2563eb",
              weight: 2,
              fillOpacity: 0.2,
              dashArray: feature.verificationStatus === "verified" ? undefined : "6 4",
            },
          }).bindPopup(`${feature.label} — ${feature.verificationStatus.replaceAll("_", " ")}${feature.verificationStatus !== "verified" ? " (unverified / approximate)" : ""}`);
          layer.addTo(map);
        } catch {
          // Invalid GeoJSON for this feature; skip it rather than break the whole map.
        }
      }
    })();

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [features, center]);

  return <div ref={containerRef} className="h-[500px] w-full rounded-lg border border-slate-200" />;
}

"use client";

import dynamic from "next/dynamic";
import type { MapFeature } from "./leaflet-map";

const LeafletMap = dynamic(() => import("./leaflet-map").then((m) => m.LeafletMap), {
  ssr: false,
  loading: () => <div className="flex h-[500px] w-full items-center justify-center rounded-lg border border-slate-200 text-sm text-slate-400">Loading map…</div>,
});

export function MapExplorer({ features, center }: { features: MapFeature[]; center: [number, number] }) {
  return <LeafletMap features={features} center={center} />;
}

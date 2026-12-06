import { useEffect, useRef, useState } from "react";
import type { Map as MapLibreMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { KIND, type Kind, type Place } from "../lib/places";

const STYLE = "https://tiles.openfreemap.org/styles/positron";
const CENTER: [number, number] = [-122.03, 37.32];

/** Small square footprint (metres) around a point, so each record stands up as a coloured block. */
function square(lon: number, lat: number, m: number): [number, number][] {
  const dLat = m / 111_320;
  const dLon = m / (111_320 * Math.cos((lat * Math.PI) / 180));
  return [[lon - dLon, lat - dLat], [lon + dLon, lat - dLat], [lon + dLon, lat + dLat], [lon - dLon, lat + dLat], [lon - dLon, lat - dLat]];
}

export interface MapItem { place: Place; kind: Kind }

export function CityMap({ items, selected, onSelect, onEmpty, focus }: {
  items: MapItem[];
  focus?: { lng: number; lat: number; n: number } | null;
  selected: string | null;
  onSelect: (id: string) => void;
  onEmpty: (lngLat: { lng: number; lat: number }) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef<unknown>({ type: "FeatureCollection", features: [] });
  const handlers = useRef({ onSelect, onEmpty });
  useEffect(() => {
    handlers.current = { onSelect, onEmpty };
  }, [onSelect, onEmpty]);

  const geojson = {
    type: "FeatureCollection" as const,
    features: items.map(({ place, kind }) => ({
      type: "Feature" as const,
      id: Number(place.id.slice(1)),
      properties: {
        id: place.id,
        color: KIND[kind].color,
        height: Math.min(150, 12 + Math.sqrt(place.homes) * 4) + (place.id === selected ? 45 : 0),
        sel: place.id === selected ? 1 : 0,
      },
      geometry: { type: "Polygon" as const, coordinates: [square(place.lon, place.lat, place.homes >= 5 ? 24 : 15)] },
    })),
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const maplibre = await import("maplibre-gl");
        maplibre.setWorkerUrl(`${location.origin}${import.meta.env.BASE_URL}maplibre/maplibre-gl-worker.mjs`);
        if (cancelled || !box.current) return;
        const m = new maplibre.Map({ container: box.current, style: STYLE, center: CENTER, zoom: 13.9, pitch: 50, bearing: -15, maxPitch: 75 });
        m.addControl(new maplibre.NavigationControl({ visualizePitch: true }), "top-right");
        m.on("load", () => {
          m.addLayer({
            id: "city-blocks",
            type: "fill-extrusion",
            source: "openmaptiles",
            "source-layer": "building",
            minzoom: 12,
            paint: {
              "fill-extrusion-color": "#d5dbe1",
              "fill-extrusion-height": ["coalesce", ["get", "render_height"], 6],
              "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
              "fill-extrusion-opacity": 0.8,
            },
          });
          m.addSource("records", { type: "geojson", data: latest.current as never });
          m.addLayer({
            id: "records",
            type: "fill-extrusion",
            source: "records",
            paint: {
              "fill-extrusion-color": ["get", "color"],
              "fill-extrusion-height": ["get", "height"],
              "fill-extrusion-opacity": 0.92,
            },
          });
          m.on("click", (e) => {
            const hit = m.queryRenderedFeatures(e.point, { layers: ["records"] })[0];
            if (hit) handlers.current.onSelect(String(hit.properties.id));
            else handlers.current.onEmpty(e.lngLat);
          });
          m.on("mouseenter", "records", () => (m.getCanvas().style.cursor = "pointer"));
          m.on("mouseleave", "records", () => (m.getCanvas().style.cursor = ""));
        });
        m.on("error", (e) => console.warn("map:", e.error?.message));
        map.current = m;
      } catch {
        setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
    // The map is created once; data updates go through the effect below.
     
  }, []);

  useEffect(() => {
    latest.current = geojson;
    const src = map.current?.getSource("records") as { setData?: (d: unknown) => void } | undefined;
    src?.setData?.(geojson);
    // geojson is derived from items and selected.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, selected]);

  const pin = useRef<{ remove: () => void } | null>(null);
  useEffect(() => {
    const m = map.current;
    if (!focus) { pin.current?.remove(); pin.current = null; return; }
    if (!m) return;
    m.easeTo({ center: [focus.lng, focus.lat], zoom: 17, duration: 800 });
    void import("maplibre-gl").then((ml) => {
      pin.current?.remove();
      pin.current = new ml.Marker({ color: "#d98e04" }).setLngLat([focus.lng, focus.lat]).addTo(m);
    });
  }, [focus]);

  const lastFly = useRef<string | null>(null);
  useEffect(() => {
    const m = map.current;
    const sel = items.find((i) => i.place.id === selected);
    if (!m || !sel || lastFly.current === selected) return;
    lastFly.current = selected;
    m.easeTo({ center: [sel.place.lon, sel.place.lat], zoom: Math.max(m.getZoom(), 15.5), duration: 700 });
  }, [items, selected]);

  if (failed) return <div className="map map-failed">The 3D map needs WebGL, which this browser does not support. Use the search box instead.</div>;
  return <div ref={box} className="map" role="application" aria-label="3D map of Cupertino housing records. Drag to pan, right-drag or Ctrl-drag to tilt and turn." />;
}

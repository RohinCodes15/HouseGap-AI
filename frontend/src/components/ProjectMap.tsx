import * as maplibregl from "maplibre-gl";
import type { GeoJSONSource, Map as MapLibreMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { useEffect, useRef } from "react";
import { markSize, toGeoJson, type ExplorerRow } from "../lib/explorer";
import { MARK_PATHS } from "./marks";

interface ProjectMapProps {
  rows: ExplorerRow[];
  selectedKey: string | null;
  onSelect: (key: string) => void;
}

// Vite bundles the map into a hashed chunk, so MapLibre cannot find its sibling worker file; point it at the emitted asset.
maplibregl.setWorkerUrl(workerUrl);

const SOURCE = "projects";
const FLY_MS = 900;
const reducedMotion = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function pointButton(row: ExplorerRow, onSelect: (key: string) => void): HTMLButtonElement {
  const size = markSize(row.units);
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "map-mark";
  btn.dataset.key = row.key;
  btn.style.width = btn.style.height = `${size}px`;
  btn.setAttribute("aria-label", `${row.jurisdiction}, ${row.units} lower-income homes, approximate area`);
  btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${MARK_PATHS[row.status ?? "unknown"]}</svg>`;
  btn.addEventListener("click", () => onSelect(row.key));
  return btn;
}

function clusterButton(count: number, onClick: () => void): HTMLButtonElement {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "map-cluster";
  const size = Math.min(56, 28 + Math.log2(count) * 6);
  btn.style.width = btn.style.height = `${size}px`;
  btn.textContent = String(count);
  btn.setAttribute("aria-label", `${count} projects grouped here. Activate to zoom in.`);
  btn.addEventListener("click", onClick);
  return btn;
}

/**
 * Lazy-loaded. Mounted only when validated records carry coarsened coordinates.
 * Blank basemap on purpose: no tile provider has been chosen or licence-checked, so no street or parcel layer is drawn.
 * Clusters and points are real buttons (keyboard reachable, labelled); cluster counts need no glyph server.
 */
export default function ProjectMap({ rows, selectedKey, onSelect }: ProjectMapProps) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const markers = useRef(new Map<string, Marker>());
  const rowsRef = useRef(rows);
  const onSelectRef = useRef(onSelect);
  const selectedRef = useRef(selectedKey);
  // Latest props for map callbacks that outlive a render.
  useEffect(() => {
    rowsRef.current = rows;
    onSelectRef.current = onSelect;
    selectedRef.current = selectedKey;
  });

  useEffect(() => {
    if (!host.current) return;
    const m = new maplibregl.Map({
      container: host.current,
      style: { version: 8, sources: {}, layers: [{ id: "bg", type: "background", paint: { "background-color": "#EDE8DC" } }] },
      center: [0, 0],
      zoom: 2,
      fadeDuration: 0,
      attributionControl: false,
      cooperativeGestures: true,
    });
    map.current = m;
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    const sync = () => {
      if (!m.getSource(SOURCE)) return;
      const live = new Set<string>();
      for (const f of m.querySourceFeatures(SOURCE)) {
        const p = f.properties as Record<string, unknown>;
        const coords = (f.geometry as unknown as { coordinates: [number, number] }).coordinates;
        const id = p.cluster ? `c${p.cluster_id}` : String(p.key);
        if (live.has(id)) continue;
        live.add(id);
        if (markers.current.has(id)) continue;
        let el: HTMLButtonElement;
        if (p.cluster) {
          el = clusterButton(Number(p.point_count), () => {
            void (m.getSource(SOURCE) as GeoJSONSource).getClusterExpansionZoom(Number(p.cluster_id)).then((zoom) => {
              if (reducedMotion()) m.jumpTo({ center: coords, zoom });
              else m.easeTo({ center: coords, zoom, duration: FLY_MS / 2 });
            });
          });
        } else {
          const row = rowsRef.current.find((r) => r.key === id);
          if (!row) continue;
          el = pointButton(row, (k) => onSelectRef.current(k));
          el.classList.toggle("is-selected", id === selectedRef.current);
        }
        markers.current.set(id, new maplibregl.Marker({ element: el }).setLngLat(coords).addTo(m));
      }
      for (const [id, marker] of markers.current) {
        if (!live.has(id)) {
          marker.remove();
          markers.current.delete(id);
        }
      }
    };

    m.on("load", () => {
      m.addSource(SOURCE, { type: "geojson", data: toGeoJson(rowsRef.current), cluster: true, clusterRadius: 48, clusterMaxZoom: 12 });
      // Invisible layer: querySourceFeatures only works for sources some layer uses.
      m.addLayer({ id: "projects-hit", type: "circle", source: SOURCE, paint: { "circle-opacity": 0, "circle-radius": 1 } });
      m.on("render", sync);
    });

    const current = markers.current;
    return () => {
      current.clear();
      m.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const apply = () => {
      (m.getSource(SOURCE) as GeoJSONSource | undefined)?.setData(toGeoJson(rows));
      for (const marker of markers.current.values()) marker.remove();
      markers.current.clear();
      const pts = rows.filter((r) => r.location);
      if (!pts.length) return;
      const b = new maplibregl.LngLatBounds();
      for (const r of pts) b.extend([r.location!.lng, r.location!.lat]);
      m.fitBounds(b, { padding: 64, maxZoom: 11, duration: reducedMotion() ? 0 : FLY_MS });
    };
    if (m.loaded()) apply();
    else m.once("load", apply);
  }, [rows]);

  useEffect(() => {
    const m = map.current;
    for (const [id, marker] of markers.current) marker.getElement().classList.toggle("is-selected", id === selectedKey);
    const row = rows.find((r) => r.key === selectedKey);
    if (!m || !row?.location) return;
    const target = { center: [row.location.lng, row.location.lat] as [number, number], zoom: Math.max(m.getZoom(), 10) };
    if (reducedMotion()) m.jumpTo(target);
    else m.flyTo({ ...target, duration: FLY_MS, essential: false });
  }, [selectedKey, rows]);

  return <div ref={host} className="map" role="region" aria-label="Map of projects. Every project is also in the list." />;
}

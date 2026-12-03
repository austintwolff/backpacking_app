'use dom';

import 'maplibre-gl/dist/maplibre-gl.css';

import type { Feature, FeatureCollection } from 'geojson';
import maplibregl, {
  type ExpressionSpecification,
  type GeoJSONSource,
  type StyleSpecification,
} from 'maplibre-gl';
import { useEffect, useRef } from 'react';

import { circleRing } from '@/lib/geo';

/**
 * The globe. It is a DOM component: on the web it renders inline, and in the native apps
 * Expo runs this same file inside a web view, so there is one map implementation for
 * every platform. All app chrome around it is native.
 */

export interface GlobePlace {
  id: string;
  name: string;
  lat: number;
  lng: number;
  status: 'wishlist' | 'visited';
  stars: number;
  seenRadiusKm: number;
}

export interface GlobeFocus {
  lat: number;
  lng: number;
  zoom: number;
  /** A new key re-triggers the flight even when the target is unchanged. */
  key: number;
}

interface GlobeProps {
  places: GlobePlace[];
  /** Which pins to draw. The tint over visited ground is always drawn. */
  show: 'all' | 'wishlist' | 'visited';
  selectedId: string | null;
  focus: GlobeFocus | null;
  /** Height of native UI covering the top of the globe, in CSS pixels. */
  topInset: number;
  /** Height of native UI covering the bottom of the globe, in CSS pixels. */
  bottomInset: number;
  onSelect: (id: string | null) => Promise<void>;
  /** Long press on touch screens, right click with a mouse. */
  onPickPoint: (lat: number, lng: number) => Promise<void>;
  dom?: import('expo/dom').DOMProps;
}

// Pins must read against satellite imagery, so they are brighter than the app's UI colours.
const WISH = '#F4C430';
const BEEN = '#FF6B5E';
const PIN_STROKE = '#16261D';
const CANVAS = '#F5F4EF';
const LABEL_PREFIX = 'label:';
const TAP_SLOP = 16;
const LONG_PRESS_MS = 550;

const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] };
const isVisited: ExpressionSpecification = ['==', ['get', 'status'], 'visited'];

const STYLE: StyleSpecification = {
  version: 8,
  projection: { type: 'globe' },
  sky: {
    'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0],
  },
  sources: {
    imagery: {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 17,
      attribution: 'Imagery © Esri, Maxar, Earthstar Geographics',
    },
    reference: {
      type: 'raster',
      tiles: [
        'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 13,
    },
    seen: { type: 'geojson', data: EMPTY },
    places: { type: 'geojson', data: EMPTY },
  },
  layers: [
    { id: 'imagery', type: 'raster', source: 'imagery' },
    { id: 'reference', type: 'raster', source: 'reference', paint: { 'raster-opacity': 0.85 } },
    // Each visited place contributes three nested rings, so the tint is densest at the centre.
    {
      id: 'seen-fill',
      type: 'fill',
      source: 'seen',
      paint: { 'fill-color': BEEN, 'fill-opacity': 0.17, 'fill-antialias': false },
    },
    {
      id: 'seen-edge',
      type: 'line',
      source: 'seen',
      filter: ['==', ['get', 'ring'], 0],
      paint: { 'line-color': '#FF9B90', 'line-opacity': 0.55, 'line-width': 1.2, 'line-blur': 1.5 },
    },
    {
      id: 'place-halo',
      type: 'circle',
      source: 'places',
      paint: {
        'circle-radius': ['case', isVisited, 11, ['+', 9, ['get', 'stars']]],
        'circle-color': ['case', isVisited, BEEN, WISH],
        'circle-opacity': 0.34,
        'circle-blur': 0.5,
      },
    },
    {
      id: 'place-core',
      type: 'circle',
      source: 'places',
      paint: {
        'circle-radius': ['case', isVisited, 5, ['+', 3, ['*', 0.7, ['get', 'stars']]]],
        'circle-color': ['case', isVisited, BEEN, WISH],
        'circle-stroke-color': PIN_STROKE,
        'circle-stroke-width': 1.5,
      },
    },
    {
      id: 'place-selected',
      type: 'circle',
      source: 'places',
      filter: ['==', ['get', 'id'], ''],
      paint: {
        'circle-radius': 13,
        'circle-color': 'rgba(255,255,255,0.12)',
        'circle-stroke-color': '#FFFFFF',
        'circle-stroke-width': 2.5,
      },
    },
    // Labels are drawn to images on demand (see `styleimagemissing`), so no font server is needed.
    {
      id: 'place-label',
      type: 'symbol',
      source: 'places',
      layout: {
        'icon-image': ['concat', LABEL_PREFIX, ['get', 'name']],
        'icon-anchor': 'top',
        'icon-offset': [0, 10],
        'icon-padding': 4,
        'symbol-sort-key': ['-', 0, ['get', 'stars']],
      },
    },
  ],
};

function placeFeatures(places: GlobePlace[], show: GlobeProps['show']): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: places
      .filter((p) => show === 'all' || p.status === show)
      .map((p) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
        properties: { id: p.id, name: p.name, status: p.status, stars: p.stars },
      })),
  };
}

function seenFeatures(places: GlobePlace[]): FeatureCollection {
  const features: Feature[] = [];
  for (const p of places) {
    if (p.status !== 'visited' || p.seenRadiusKm <= 0) continue;
    [1, 0.66, 0.33].forEach((fraction, ring) => {
      features.push({
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [circleRing(p.lng, p.lat, p.seenRadiusKm * fraction)],
        },
        properties: { ring },
      });
    });
  }
  return { type: 'FeatureCollection', features };
}

function renderLabel(text: string): ImageData {
  const scale = 2;
  const label = text.length > 26 ? `${text.slice(0, 25).trimEnd()}…` : text;
  const font = `600 ${12 * scale}px Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.font = font;
  const padX = 7 * scale;
  const height = 20 * scale;
  const width = Math.ceil(ctx.measureText(label).width) + padX * 2;
  canvas.width = width;
  canvas.height = height;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, height / 2);
  ctx.fill();
  ctx.font = font;
  ctx.fillStyle = '#16261D';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, padX, height / 2 + scale);
  return ctx.getImageData(0, 0, width, height);
}

/**
 * Zoom at which the whole globe fits the container with a margin. The globe's on-screen
 * diameter is worldSize / (π · cos(latitude)), where worldSize is 512 · 2^zoom.
 */
function wholeGlobeZoom(container: HTMLElement, lat: number): number {
  const diameter = Math.min(container.clientWidth, container.clientHeight) * 0.86;
  return Math.max(0, Math.log2((diameter * Math.PI * Math.cos((lat * Math.PI) / 180)) / 512));
}

/** Pushes the current props into a loaded map. */
function applyProps(
  map: maplibregl.Map,
  { places, show, selectedId, focus, bottomInset }: GlobeProps,
  flownKey: { current: number | null },
) {
  (map.getSource('places') as GeoJSONSource).setData(placeFeatures(places, show));
  (map.getSource('seen') as GeoJSONSource).setData(seenFeatures(places));
  map.setFilter('place-selected', ['==', ['get', 'id'], selectedId ?? '']);
  if (focus && focus.key !== flownKey.current) {
    flownKey.current = focus.key;
    map.flyTo({
      center: [focus.lng, focus.lat],
      zoom: focus.zoom,
      padding: { top: 0, left: 0, right: 0, bottom: bottomInset },
      duration: 2200,
      essential: true,
    });
  }
}

export default function GlobeDom(props: GlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const loadedRef = useRef(false);
  const flownKeyRef = useRef<number | null>(null);
  // The map's event handlers are bound once, so they read the latest props through a ref.
  const latest = useRef(props);

  const { topInset } = props;

  useEffect(() => {
    document.documentElement.style.background = CANVAS;
    document.body.style.margin = '0';
    document.body.style.background = CANVAS;
    document.body.style.overscrollBehavior = 'none';

    // Open on the newest place, but never looking down on a pole.
    const newest = latest.current.places[latest.current.places.length - 1];
    const center: [number, number] = newest
      ? [newest.lng, Math.max(-40, Math.min(40, newest.lat))]
      : [-100, 30];
    const container = containerRef.current!;
    const map = new maplibregl.Map({
      container,
      style: STYLE,
      center,
      zoom: wholeGlobeZoom(container, center[1]),
      minZoom: 0,
      maxZoom: 17,
      maxPitch: 70,
      attributionControl: false,
      // Phones report a ratio of 3; drawing satellite imagery at 2 is far cheaper and looks the same.
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
    });
    mapRef.current = map;
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'top-right');
    map.touchZoomRotate.enable();
    map.dragRotate.disable();
    map.touchPitch.enable();

    map.on('styleimagemissing', (e) => {
      if (!e.id.startsWith(LABEL_PREFIX) || map.hasImage(e.id)) return;
      map.addImage(e.id, renderLabel(e.id.slice(LABEL_PREFIX.length)), { pixelRatio: 2 });
    });

    // Draw pins as soon as the style is ready, without waiting for every imagery tile.
    map.once('style.load', () => {
      loadedRef.current = true;
      applyProps(map, latest.current, flownKeyRef);
    });

    map.on('click', (e) => {
      const { x, y } = e.point;
      const hits = map.queryRenderedFeatures(
        [
          [x - TAP_SLOP, y - TAP_SLOP],
          [x + TAP_SLOP, y + TAP_SLOP],
        ],
        { layers: ['place-core'] },
      );
      let best: string | null = null;
      let bestDistance = Infinity;
      for (const hit of hits) {
        if (hit.geometry.type !== 'Point') continue;
        const [lng, lat] = hit.geometry.coordinates;
        const p = map.project([lng, lat]);
        const distance = Math.hypot(p.x - x, p.y - y);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = String(hit.properties.id);
        }
      }
      void latest.current.onSelect(best);
    });

    // Long press to drop a pin. Browsers do not report long presses, so time the touch.
    let timer: ReturnType<typeof setTimeout> | undefined;
    let start: maplibregl.Point | null = null;
    const cancel = () => {
      clearTimeout(timer);
      start = null;
    };
    map.on('touchstart', (e) => {
      cancel();
      if (e.originalEvent.touches.length !== 1) return;
      start = e.point;
      const { lat, lng } = e.lngLat;
      timer = setTimeout(() => {
        start = null;
        void latest.current.onPickPoint(lat, lng);
      }, LONG_PRESS_MS);
    });
    map.on('touchmove', (e) => {
      if (start && e.point.dist(start) > 8) cancel();
    });
    map.on('touchend', cancel);
    map.on('touchcancel', cancel);
    map.on('contextmenu', (e) => {
      e.preventDefault();
      void latest.current.onPickPoint(e.lngLat.lat, e.lngLat.lng);
    });

    return () => {
      cancel();
      loadedRef.current = false;
      mapRef.current = null;
      map.remove();
    };
  }, []);

  useEffect(() => {
    latest.current = props;
    const map = mapRef.current;
    if (map && loadedRef.current) applyProps(map, props, flownKeyRef);
  });

  return (
    <>
      <style>{`
        .globe-root { position: absolute; inset: 0; overflow: hidden;
          background: radial-gradient(ellipse at 50% 42%, #ffffff 0%, #f5f4ef 46%, #e3e8de 100%); }
        .globe-root .maplibregl-canvas { outline: none; }
        .globe-root .maplibregl-ctrl-top-right { top: ${topInset}px; }
        .globe-root .maplibregl-ctrl-attrib { background: rgba(255, 255, 255, 0.82); color: #5c6b61; }
        .globe-root .maplibregl-ctrl-attrib a { color: #5c6b61; }
      `}</style>
      <div ref={containerRef} className="globe-root" />
    </>
  );
}

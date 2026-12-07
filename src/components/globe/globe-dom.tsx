'use dom';

import 'maplibre-gl/dist/maplibre-gl.css';

import type { Feature, FeatureCollection } from 'geojson';
import maplibregl, {
  type ExpressionSpecification,
  type GeoJSONSource,
  type LayerSpecification,
  type StyleSpecification,
} from 'maplibre-gl';
import { useEffect, useRef } from 'react';

import { circleRing } from '@/lib/geo';

/**
 * The globe. It is a DOM component: on the web it renders inline, and in the native apps
 * Expo runs this same file inside a web view, so there is one map implementation for
 * every platform. All app chrome around it is native.
 *
 * Satellite imagery is the base. Names, borders, peaks and trails are drawn over it as
 * vector text, and your own places on top of those.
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
/** The sky behind the globe: the app's dark green, taken almost to black. */
const NIGHT = '#08160F';
/** Name of a one-pixel transparent image, stretched to reserve room around a dot. */
const PIN_SPACE = 'pin-space';
const TAP_SLOP = 16;
const LONG_PRESS_MS = 550;

/** Below this zoom a place is only its dot. Its name appears once you are looking at its region. */
const PLACE_LABEL_ZOOM = 6.5;

const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] };
const isVisited: ExpressionSpecification = ['==', ['get', 'status'], 'visited'];

/**
 * Map text comes from OpenFreeMap: vector tiles of OpenStreetMap names, drawn as real text
 * over the imagery so it stays sharp at any zoom and follows the curve of the globe.
 */
const LABEL_TILES = 'https://tiles.openfreemap.org/planet';
const GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';
const REGULAR = ['Noto Sans Regular'];
const BOLD = ['Noto Sans Bold'];
const ITALIC = ['Noto Sans Italic'];

/** English where the map has it, then a Latin-script name, then the local one. */
const NAME: ExpressionSpecification = ['coalesce', ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']];
const isPoint: ExpressionSpecification = ['==', ['geometry-type'], 'Point'];
const isLine: ExpressionSpecification = ['==', ['geometry-type'], 'LineString'];

// White text with a soft dark edge reads over forest, snow and sea alike.
const HALO = 'rgba(8, 20, 14, 0.8)';
const WATER_TEXT = '#CFE8F5';
const WATER_HALO = 'rgba(6, 30, 46, 0.75)';

type SymbolLayer = Extract<LayerSpecification, { type: 'symbol' }>;

interface LabelOptions {
  id: string;
  /** Layer of the vector tiles to read names from. */
  from: string;
  filter?: ExpressionSpecification;
  minzoom?: number;
  maxzoom?: number;
  font?: string[];
  size: NonNullable<SymbolLayer['layout']>['text-size'];
  color?: string;
  halo?: string;
  opacity?: number;
  /** Extra layout, such as capitals or text that runs along a line. */
  layout?: SymbolLayer['layout'];
}

/** One kind of map text. Kinds listed later win when two labels want the same spot. */
function label({
  id,
  from,
  filter,
  minzoom,
  maxzoom,
  font = REGULAR,
  size,
  color = '#FFFFFF',
  halo = HALO,
  opacity = 1,
  layout,
}: LabelOptions): SymbolLayer {
  return {
    id,
    type: 'symbol',
    source: 'labels',
    'source-layer': from,
    ...(filter ? { filter } : {}),
    ...(minzoom === undefined ? {} : { minzoom }),
    ...(maxzoom === undefined ? {} : { maxzoom }),
    layout: {
      'text-field': NAME,
      'text-font': font,
      'text-size': size,
      'text-max-width': 8,
      'text-padding': 4,
      'symbol-sort-key': ['coalesce', ['get', 'rank'], 99],
      ...layout,
    },
    paint: {
      'text-color': color,
      'text-opacity': opacity,
      'text-halo-color': halo,
      'text-halo-width': 1.3,
      'text-halo-blur': 0.6,
    },
  };
}

const placeClass = (...classes: string[]): ExpressionSpecification => ['in', ['get', 'class'], ['literal', classes]];
const rankAtMost = (rank: number): ExpressionSpecification => ['<=', ['coalesce', ['get', 'rank'], 99], rank];

const MAP_LABELS: SymbolLayer[] = [
  // Least important first: roads and trails, then water, land features, and settlements.
  label({
    id: 'road-name',
    from: 'transportation_name',
    filter: placeClass('motorway', 'trunk', 'primary', 'secondary'),
    minzoom: 11.5,
    size: 11,
    opacity: 0.8,
    layout: { 'symbol-placement': 'line', 'text-letter-spacing': 0.04 },
  }),
  label({
    id: 'trail-name',
    from: 'transportation_name',
    filter: placeClass('path', 'track'),
    minzoom: 12.5,
    font: ITALIC,
    size: 11.5,
    color: '#F3E7C3',
    layout: { 'symbol-placement': 'line', 'text-letter-spacing': 0.03 },
  }),
  label({
    id: 'river-name',
    from: 'waterway',
    filter: isLine,
    minzoom: 11,
    font: ITALIC,
    size: 11.5,
    color: WATER_TEXT,
    halo: WATER_HALO,
    layout: { 'symbol-placement': 'line', 'text-letter-spacing': 0.08 },
  }),
  label({
    id: 'lake-name',
    from: 'water_name',
    filter: ['all', isPoint, ['!', placeClass('ocean', 'sea')]],
    minzoom: 7,
    font: ITALIC,
    size: ['interpolate', ['linear'], ['zoom'], 7, 11, 13, 13.5],
    color: WATER_TEXT,
    halo: WATER_HALO,
    layout: { 'text-max-width': 6 },
  }),
  label({
    id: 'sea-name',
    from: 'water_name',
    filter: ['all', isPoint, placeClass('ocean', 'sea')],
    font: ITALIC,
    size: ['interpolate', ['linear'], ['zoom'], 1, ['case', placeClass('ocean'), 13, 10.5], 6, ['case', placeClass('ocean'), 19, 14]],
    color: WATER_TEXT,
    halo: WATER_HALO,
    opacity: 0.9,
    layout: { 'text-letter-spacing': 0.18, 'text-max-width': 6 },
  }),
  label({
    id: 'park-name',
    from: 'park',
    filter: ['all', isPoint, ['has', 'name']],
    minzoom: 6.5,
    font: ITALIC,
    size: ['interpolate', ['linear'], ['zoom'], 6.5, 10.5, 12, 13],
    color: '#D9F2CF',
    layout: { 'text-max-width': 7 },
  }),
  label({
    id: 'peak-name',
    from: 'mountain_peak',
    filter: ['has', 'name'],
    minzoom: 8.5,
    size: ['interpolate', ['linear'], ['zoom'], 8.5, 10.5, 13, 12.5],
    layout: {
      // A peak or pass with its height, as a topo map prints it.
      'text-field': [
        'format',
        NAME,
        {},
        ['case', ['has', 'ele_ft'], ['concat', '\n', ['number-format', ['get', 'ele_ft'], { 'max-fraction-digits': 0 }], ' ft'], ''],
        { 'font-scale': 0.85, 'text-font': ['literal', ITALIC] },
      ],
      'text-max-width': 7,
    },
  }),
  label({
    id: 'hamlet-name',
    from: 'place',
    filter: ['!', placeClass('city', 'town', 'village', 'state', 'province', 'country', 'continent')],
    minzoom: 11.5,
    size: 11.5,
    opacity: 0.9,
  }),
  label({ id: 'village-name', from: 'place', filter: placeClass('village'), minzoom: 9.5, size: 12 }),
  label({
    id: 'town-name',
    from: 'place',
    filter: placeClass('town'),
    minzoom: 7,
    size: ['interpolate', ['linear'], ['zoom'], 7, 11.5, 12, 14],
  }),
  label({
    id: 'state-name',
    from: 'place',
    filter: placeClass('state', 'province'),
    minzoom: 3.6,
    maxzoom: 8,
    size: ['interpolate', ['linear'], ['zoom'], 3.6, 9.5, 7, 13],
    opacity: 0.78,
    layout: { 'text-transform': 'uppercase', 'text-letter-spacing': 0.16, 'text-max-width': 6 },
  }),
  // Cities come in by importance, so a continent shows a handful and a region shows them all.
  label({
    id: 'city-name',
    from: 'place',
    filter: placeClass('city'),
    minzoom: 6,
    font: BOLD,
    size: ['interpolate', ['linear'], ['zoom'], 6, 12, 11, 16],
  }),
  label({
    id: 'city-name-major',
    from: 'place',
    filter: ['all', placeClass('city'), rankAtMost(5)],
    minzoom: 4.4,
    maxzoom: 6,
    font: BOLD,
    size: 12,
  }),
  label({
    id: 'city-name-world',
    from: 'place',
    filter: ['all', placeClass('city'), rankAtMost(2)],
    minzoom: 3,
    maxzoom: 4.4,
    font: BOLD,
    size: 11,
  }),
  label({
    id: 'country-name',
    from: 'place',
    filter: placeClass('country'),
    maxzoom: 7.5,
    font: BOLD,
    size: [
      'interpolate',
      ['linear'],
      ['zoom'],
      1,
      ['case', rankAtMost(1), 11, 9.5],
      4,
      ['case', rankAtMost(1), 15, 12.5],
      7,
      ['case', rankAtMost(1), 19, 16],
    ],
    layout: { 'text-transform': 'uppercase', 'text-letter-spacing': 0.14, 'text-max-width': 6 },
  }),
];

const STYLE: StyleSpecification = {
  version: 8,
  projection: { type: 'globe' },
  glyphs: GLYPHS,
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
    labels: { type: 'vector', url: LABEL_TILES },
    seen: { type: 'geojson', data: EMPTY },
    places: { type: 'geojson', data: EMPTY },
  },
  layers: [
    { id: 'imagery', type: 'raster', source: 'imagery' },
    {
      id: 'border-state',
      type: 'line',
      source: 'labels',
      'source-layer': 'boundary',
      filter: ['all', ['==', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]],
      minzoom: 3.6,
      paint: { 'line-color': '#FFFFFF', 'line-opacity': 0.26, 'line-width': 0.7, 'line-dasharray': [3, 2.5] },
    },
    {
      id: 'border-country',
      type: 'line',
      source: 'labels',
      'source-layer': 'boundary',
      filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]],
      paint: {
        'line-color': '#FFFFFF',
        'line-opacity': 0.5,
        'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.6, 8, 1.6],
      },
    },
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
    ...MAP_LABELS,
    // From far out a place is a plain dot, yellow for the wishlist and red for been. Closer
    // in the dot grows, wishlist places by their stars, and picks up a glow.
    {
      id: 'place-halo',
      type: 'circle',
      source: 'places',
      minzoom: 4,
      paint: {
        'circle-radius': [
          'interpolate',
          ['linear'],
          ['zoom'],
          4,
          6,
          PLACE_LABEL_ZOOM,
          ['case', isVisited, 11, ['+', 9, ['get', 'stars']]],
        ],
        'circle-color': ['case', isVisited, BEEN, WISH],
        'circle-opacity': ['interpolate', ['linear'], ['zoom'], 4, 0, PLACE_LABEL_ZOOM, 0.34],
        'circle-blur': 0.5,
      },
    },
    {
      id: 'place-core',
      type: 'circle',
      source: 'places',
      paint: {
        'circle-radius': [
          'interpolate',
          ['linear'],
          ['zoom'],
          3,
          3.6,
          PLACE_LABEL_ZOOM,
          ['case', isVisited, 5, ['+', 3, ['*', 0.7, ['get', 'stars']]]],
        ],
        'circle-color': ['case', isVisited, BEEN, WISH],
        'circle-stroke-color': PIN_STROKE,
        'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 3, 1, PLACE_LABEL_ZOOM, 1.5],
      },
    },
    {
      id: 'place-selected',
      type: 'circle',
      source: 'places',
      filter: ['==', ['get', 'id'], ''],
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 9, PLACE_LABEL_ZOOM, 13],
        'circle-color': 'rgba(255,255,255,0.12)',
        'circle-stroke-color': '#FFFFFF',
        'circle-stroke-width': 2.5,
      },
    },
    // An invisible box over each dot, so map text is laid out around your places and never
    // across them.
    {
      id: 'place-space',
      type: 'symbol',
      source: 'places',
      layout: {
        'icon-image': PIN_SPACE,
        'icon-size': ['interpolate', ['linear'], ['zoom'], 3, 12, PLACE_LABEL_ZOOM, 28],
        'icon-allow-overlap': true,
      },
    },
    // Last, so your own places win over map text when both want the same spot.
    {
      id: 'place-label',
      type: 'symbol',
      source: 'places',
      minzoom: PLACE_LABEL_ZOOM,
      layout: {
        'text-field': ['get', 'name'],
        'text-font': BOLD,
        'text-size': ['interpolate', ['linear'], ['zoom'], PLACE_LABEL_ZOOM, 12.5, 12, 15],
        'text-anchor': 'top',
        'text-offset': [0, 0.9],
        'text-max-width': 9,
        'text-padding': 3,
        'symbol-sort-key': ['-', 0, ['get', 'stars']],
      },
      paint: {
        'text-color': ['case', isVisited, '#FFD9D3', '#FFE9A6'],
        'text-opacity': ['interpolate', ['linear'], ['zoom'], PLACE_LABEL_ZOOM, 0, PLACE_LABEL_ZOOM + 0.6, 1],
        'text-halo-color': 'rgba(8, 20, 14, 0.9)',
        'text-halo-width': 1.6,
        'text-halo-blur': 0.4,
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

/**
 * A sparse field of stars for behind the globe, as a tiling SVG. The positions come from a
 * fixed seed, so the sky is the same on every visit.
 */
function starField(): string {
  let seed = 11;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const stars = Array.from({ length: 150 }, () => {
    const x = (next() * SKY_TILE).toFixed(1);
    const y = (next() * SKY_TILE).toFixed(1);
    // Mostly faint specks, with the occasional brighter star.
    const radius = (0.35 + next() ** 4 * 1.1).toFixed(2);
    const opacity = (0.2 + next() * 0.55).toFixed(2);
    return `<circle cx='${x}' cy='${y}' r='${radius}' opacity='${opacity}'/>`;
  });
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${SKY_TILE}' height='${SKY_TILE}' fill='#EAF3E6'>${stars.join('')}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const SKY_TILE = 720;
const STARS = starField();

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
    // The credits unfold themselves once the first tiles arrive and cover the map on a
    // phone. Marking them compact up front keeps them folded behind their button.
    container.querySelector('.maplibregl-ctrl-attrib')?.classList.add('maplibregl-compact');
    map.touchZoomRotate.enable();
    map.dragRotate.disable();
    map.touchPitch.enable();

    // Draw pins as soon as the style is ready, without waiting for every imagery tile.
    map.once('style.load', () => {
      map.addImage(PIN_SPACE, { width: 1, height: 1, data: new Uint8Array(4) });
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
          background: ${STARS},
            radial-gradient(circle at 50% 50%, #2b5c45 0%, #1a3f2f 26%, #0f261c 55%, ${NIGHT} 100%); }
        .globe-root .maplibregl-canvas { outline: none; }
        .globe-root .maplibregl-ctrl-top-right { top: ${topInset}px; }
        .globe-root .maplibregl-ctrl-attrib { background: rgba(255, 255, 255, 0.82); color: #5c6b61; }
        .globe-root .maplibregl-ctrl-attrib a { color: #5c6b61; }
      `}</style>
      <div ref={containerRef} className="globe-root" />
    </>
  );
}

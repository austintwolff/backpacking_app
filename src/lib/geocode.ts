import type { CategoryId } from './types';

/**
 * Place search backed by OpenStreetMap's Nominatim service. Its usage policy allows
 * search on submit only (no search-as-you-type) and asks apps to identify themselves,
 * so searches run when the user submits and carry an identifying header on native.
 */
const BASE = 'https://nominatim.openstreetmap.org';
const HEADERS: Record<string, string> = {
  Accept: 'application/json',
  'Accept-Language': 'en',
  ...(process.env.EXPO_OS === 'web' ? {} : { 'User-Agent': 'FarsightApp/1.0 (trip wishlist app)' }),
};

export interface PlaceMatch {
  key: string;
  name: string;
  region: string;
  lat: number;
  lng: number;
  category: CategoryId;
}

interface NominatimResult {
  place_id: number;
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
  category?: string;
  type?: string;
  addresstype?: string;
  address?: Record<string, string>;
}

function guessCategory(r: NominatimResult): CategoryId {
  const kind = r.category ?? '';
  const type = r.type ?? '';
  if (kind === 'place' && ['city', 'town', 'village', 'suburb', 'borough'].includes(type)) return 'city';
  if (kind === 'boundary' && type === 'administrative') return 'city';
  if (kind === 'highway' || kind === 'route') return 'hike';
  if (kind === 'natural' || kind === 'waterway' || kind === 'leisure') return 'nature';
  if (kind === 'boundary' && ['national_park', 'protected_area'].includes(type)) return 'nature';
  if (['tourism', 'historic', 'amenity', 'building', 'man_made'].includes(kind)) return 'landmark';
  return 'other';
}

function toMatch(r: NominatimResult): PlaceMatch {
  const parts = r.display_name.split(',').map((s) => s.trim());
  const name = r.name?.trim() || parts[0];
  const a = r.address ?? {};
  const area = a.state ?? a.region ?? a.county ?? '';
  const region = [area !== name ? area : '', a.country ?? ''].filter(Boolean).join(', ');
  return {
    key: String(r.place_id),
    name,
    region: region || parts.slice(1, 3).join(', '),
    lat: Number(r.lat),
    lng: Number(r.lon),
    category: guessCategory(r),
  };
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<PlaceMatch[]> {
  const url = `${BASE}/search?format=jsonv2&addressdetails=1&limit=8&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: HEADERS, signal });
  if (!res.ok) throw new Error(`Place search failed (${res.status})`);
  const results = (await res.json()) as NominatimResult[];
  return results.map(toMatch);
}

/** Names the spot under a dropped pin. Returns null when nothing is mapped there. */
export async function describePoint(lat: number, lng: number, signal?: AbortSignal): Promise<PlaceMatch | null> {
  const url = `${BASE}/reverse?format=jsonv2&addressdetails=1&zoom=14&lat=${lat}&lon=${lng}`;
  const res = await fetch(url, { headers: HEADERS, signal });
  if (!res.ok) throw new Error(`Place lookup failed (${res.status})`);
  const result = (await res.json()) as NominatimResult & { error?: string };
  if (result.error || !result.display_name) return null;
  const match = toMatch(result);
  // Open ocean and empty country resolve to a whole county, state or country: no name for a spot.
  const vague = ['country', 'state', 'region', 'province', 'county', 'municipality'].includes(result.addresstype ?? '');
  // Keep the exact spot the user picked, not the centre of the feature that was matched.
  return { ...match, name: vague ? '' : match.name, region: vague ? result.display_name : match.region, lat, lng };
}

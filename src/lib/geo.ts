const EARTH_RADIUS_KM = 6371.0088;
const RAD = Math.PI / 180;

/** Point reached by travelling `distanceKm` from a start along a compass bearing. */
export function destination(
  lng: number,
  lat: number,
  distanceKm: number,
  bearingDeg: number,
): [number, number] {
  const d = distanceKm / EARTH_RADIUS_KM;
  const b = bearingDeg * RAD;
  const lat1 = lat * RAD;
  const lng1 = lng * RAD;
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(b));
  const lng2 =
    lng1 +
    Math.atan2(
      Math.sin(b) * Math.sin(d) * Math.cos(lat1),
      Math.cos(d) - Math.sin(lat1) * Math.sin(lat2),
    );
  return [((lng2 / RAD + 540) % 360) - 180, lat2 / RAD];
}

/** A closed ring approximating a circle on the Earth's surface. */
export function circleRing(lng: number, lat: number, radiusKm: number, steps = 48): [number, number][] {
  const ring: [number, number][] = [];
  for (let i = 0; i < steps; i++) {
    const [x, y] = destination(lng, lat, radiusKm, (i / steps) * 360);
    // Keep longitudes continuous around the centre so rings near the antimeridian stay intact.
    ring.push([x - lng > 180 ? x - 360 : x - lng < -180 ? x + 360 : x, y]);
  }
  ring.push(ring[0]);
  return ring;
}

export function formatCoords(lat: number, lng: number): string {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}° ${ns}, ${Math.abs(lng).toFixed(4)}° ${ew}`;
}

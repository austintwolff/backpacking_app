# Farsight (working title)

A place to keep everywhere you want to go and everywhere you have been: a globe of pins,
a star-ranked wishlist, and a tint over the ground you have already explored. One codebase
for iOS, Android and the web, built with Expo (React Native).

## Run it

```bash
npm install
```

```bash
npx expo start
```

Press `w` for the web app, or scan the QR code with Expo Go on a phone.

Before committing:

```bash
npx tsc --noEmit
```

```bash
npx expo lint
```

## What is here

- **Globe** (`src/app/(tabs)/index.tsx`, `src/components/globe/globe-dom.tsx`): MapLibre GL JS
  in globe projection over satellite imagery. It is an Expo DOM component, so the same map
  code runs inline on the web and inside a web view in the native apps. Tap a pin for its
  card; press and hold (right click with a mouse) to drop a pin anywhere.
- **Wishlist** (`src/app/(tabs)/wishlist.tsx`): ranked by stars, then by head-to-head
  "which would you rather do?" answers within a star rating (`src/app/compare.tsx`,
  `src/lib/ranking.ts`). Filter by the time you have and by what is in season.
- **Been** (`src/app/(tabs)/been.tsx`): past trips with lifetime miles, days out and feet
  gained. Each trip tints a radius on the globe.
- **Trip page** (`src/app/place/[id]/index.tsx`, `src/components/trip/`): each place opens as
  a trip report in the style of the old Sierra trip-report sites: headline numbers, a ledger
  with dotted leaders, the story, photos as paper prints with captions, and a day-by-day log.
- **Add / edit** (`src/components/place-form.tsx`, `src/components/trip-report-fields.tsx`):
  search by name or use a dropped pin; for places you have been, write the report and add
  photos. Photos are resized and kept on the device (`src/lib/photo-store.ts`; IndexedDB on
  the web, `photo-store.web.ts`).

## Not built yet

- Accounts and sync. Places and photos are stored on the device (`src/lib/store.ts`). Records already
  carry UUIDs, `updatedAt` and `visibility` so they can move to a backend unchanged.
- Line-of-sight tint from real tracks. Visited places use a simple radius for now.
- Voice capture with AI trip building, photos found online, sharing and following.

## Services used

- Imagery and map labels: Esri World Imagery tiles. Fine for development; a production
  release needs a map provider account and key.
- Place search: OpenStreetMap Nominatim, on submit only, per its usage policy. A production
  release needs a hosted geocoder.

## Assets

The logo and the empty-state illustration are drawn in `assets/source/*.svg` and rendered to
PNG with `node scripts/render-assets.js .` (needs Playwright).

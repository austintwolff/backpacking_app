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

## Deploy the web app

`.github/workflows/pages.yml` builds the web app and publishes it to GitHub Pages on every
push. Pages must be switched on once, in the repository's Settings → Pages, with the source
set to "GitHub Actions". A Pages site lives under `/backpacking_app`, so that build sets
`WEB_BASE_PATH`, which `app.config.js` passes to Expo as the base path.

## What is here

- **Globe** (`src/app/(tabs)/index.tsx`, `src/components/globe/globe-dom.tsx`): MapLibre GL JS
  in globe projection over satellite imagery, with map names drawn as vector text. It is an
  Expo DOM component, so the same map code runs inline on the web and inside a web view in
  the native apps. From far out a place is a dot, yellow for the wishlist and red for been;
  its name appears once you zoom in to its region. Tap a dot for its card; press and hold
  (right click with a mouse) to drop a pin anywhere.
- **Wishlist** (`src/app/(tabs)/wishlist.tsx`): ranked by stars, then by head-to-head
  "which would you rather do?" answers within a star rating (`src/app/compare.tsx`,
  `src/lib/ranking.ts`). Filter by the time you have and by what is in season.
- **Been** (`src/app/(tabs)/been.tsx`): past trips with lifetime miles, days out and feet
  gained. Each trip tints a radius on the globe.
- **Trip page** (`src/app/place/[id]/index.tsx`, `src/components/trip/`): a place you have
  been opens as a trip report in the style of the old Sierra trip-report sites
  (`report.tsx`): headline numbers, a ledger with dotted leaders, the story, photos as paper
  prints with captions, and a day-by-day log. A wishlist place opens as a trip plan
  (`plan.tsx`) on the same paper.
- **Trip plans** (`src/lib/trip-kinds.ts`, `src/components/trip-plan-fields.tsx`): the kind
  of place picks one of three plan templates, each with its own fields, wording and layout.
  A *trail trip* (backpacking, hike) has planned miles, climb and trailhead, a route, and
  camps, sights and side trips in walking order. A *city trip* has lists of what to see,
  where to eat and stay, and things to do. A *destination* (landmark, nature, other) has how
  to get there and what to see and do. To add a kind or change one, edit `TRIP_KINDS`.
  "I went" turns the plan into the start of a trip report.
- **Add / edit** (`src/components/place-form.tsx`, `src/components/trip-report-fields.tsx`):
  search by name or use a dropped pin; plan a wishlist place, or write the report for one
  you have been to. Only a name is needed. Every part of a plan or report is an optional
  section added from a list of plus rows (`src/components/optional-sections.tsx`), so an
  entry can be one line or a full write-up. Photos are resized and kept on the device (`src/lib/photo-store.ts`;
  IndexedDB on the web, `photo-store.web.ts`).

## Not built yet

- Accounts and sync. Places and photos are stored on the device (`src/lib/store.ts`). Records already
  carry UUIDs, `updatedAt` and `visibility` so they can move to a backend unchanged.
- Line-of-sight tint from real tracks. Visited places use a simple radius for now.
- Voice capture with AI trip building, photos found online, sharing and following.

## Services used

- Imagery: Esri World Imagery tiles. Fine for development; a production release needs a
  map provider account and key.
- Map text (countries, cities, parks, peaks, lakes, trails) and borders: OpenFreeMap vector
  tiles and fonts, drawn over the imagery. Free and keyless, but a public instance with no
  uptime promise; a production release should host its own tiles or use a paid provider.
- Place search: OpenStreetMap Nominatim, on submit only, per its usage policy. A production
  release needs a hosted geocoder.

## Assets

The logo and the empty-state illustration are drawn in `assets/source/*.svg` and rendered to
PNG with `node scripts/render-assets.js .` (needs Playwright).

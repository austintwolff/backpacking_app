import type { CategoryId, StopKind } from './types';

/**
 * A trip is planned in one of three ways, chosen by the kind of place. A trail trip is a
 * route walked in order; a city trip is lists of things to see, eat and do; a destination
 * is one spot and how to reach it.
 */
export type TripKind = 'trail' | 'city' | 'destination';

export function tripKindOf(category: CategoryId): TripKind {
  if (category === 'backpacking' || category === 'hike') return 'trail';
  if (category === 'city') return 'city';
  return 'destination';
}

export interface StopKindInfo {
  /** On the tag beside a stop and on its add button. */
  label: string;
  /** Heading over a group of these stops. */
  heading: string;
  namePlaceholder: string;
  notePlaceholder: string;
}

export const STOP_KINDS: Record<StopKind, StopKindInfo> = {
  camp: {
    label: 'Camp',
    heading: 'Places to camp',
    namePlaceholder: 'Lower Dusy Basin lakes',
    notePlaceholder: 'Why here: water, views, shelter from wind',
  },
  see: {
    label: 'See',
    heading: 'Things to see',
    namePlaceholder: 'What you want to lay eyes on',
    notePlaceholder: 'Best time of day, how long to allow',
  },
  'side-trip': {
    label: 'Side trip',
    heading: 'Side trips',
    namePlaceholder: 'Knapsack Pass',
    notePlaceholder: 'How far off route, how hard',
  },
  eat: {
    label: 'Eat and drink',
    heading: 'Where to eat and drink',
    namePlaceholder: 'The place someone told you about',
    notePlaceholder: 'What to order, whether to book',
  },
  stay: {
    label: 'Stay',
    heading: 'Where to stay',
    namePlaceholder: 'A hotel, a neighbourhood, a hut',
    notePlaceholder: 'Why this one',
  },
  do: {
    label: 'Do',
    heading: 'Things to do',
    namePlaceholder: 'A walk, a market, a museum, a swim',
    notePlaceholder: 'Tickets, timing',
  },
};

export interface TripKindInfo {
  label: string;
  /** One line under the kind chips in the form, saying what the plan will hold. */
  summary: string;
  /** Planned miles, climb and a trailhead only make sense on foot. */
  onFoot: boolean;
  /** Whether stops are a route walked in order, or lists grouped by what they are. */
  ordered: boolean;
  stopKinds: StopKind[];
  stopsLabel: string;
  /** Says what the stops are, before any have been added. */
  stopsSummary: string;
  stopsHint: string;
  routeLabel: string;
  routeHint: string;
  routePlaceholder: string;
  logisticsLabel: string;
  logisticsHint: string;
  logisticsPlaceholder: string;
  whyPlaceholder: string;
}

export const TRIP_KINDS: Record<TripKind, TripKindInfo> = {
  trail: {
    label: 'Trail trip',
    summary: 'Planned as a route: where it starts, the way in, camps and things to see along it.',
    onFoot: true,
    ordered: true,
    stopKinds: ['camp', 'see', 'side-trip'],
    stopsLabel: 'Along the way',
    stopsSummary: 'Camps, sights and side trips',
    stopsHint: 'In the order you will reach them',
    routeLabel: 'The route',
    routeHint: 'The way in and out, in a few lines',
    routePlaceholder:
      'Which trailhead, over which pass, where it gets cross-country, and how you come out.',
    logisticsLabel: 'Permits and logistics',
    logisticsHint: 'Permits, bear canisters, shuttles',
    logisticsPlaceholder: 'Permit zone and quota, bear canister, shuttle, snow and water to check.',
    whyPlaceholder: 'The photo you saw, the trip report you read, the lake you keep thinking about.',
  },
  city: {
    label: 'City trip',
    summary: 'Planned as lists: what to see, where to eat and stay, and things to do.',
    onFoot: false,
    ordered: false,
    stopKinds: ['see', 'eat', 'stay', 'do'],
    stopsLabel: 'Places',
    stopsSummary: 'What to see, where to eat and stay, things to do',
    stopsHint: 'Grouped by kind on the trip page',
    routeLabel: 'The shape of the trip',
    routeHint: 'Neighbourhoods, how many days, day trips',
    routePlaceholder: 'Which neighbourhoods, how many days where, any day trips out of town.',
    logisticsLabel: 'Getting there and booking',
    logisticsHint: 'Transport and what to book ahead',
    logisticsPlaceholder: 'Flights or trains, what needs booking ahead, passes worth buying.',
    whyPlaceholder: 'What draws you here: the food, the buildings, a story someone told you.',
  },
  destination: {
    label: 'Destination',
    summary: 'Planned around one spot: how to get there, and what to see and do once you have.',
    onFoot: false,
    ordered: false,
    stopKinds: ['see', 'do', 'stay', 'eat'],
    stopsLabel: 'While you are there',
    stopsSummary: 'What to see and do, where to stay and eat',
    stopsHint: 'Grouped by kind on the trip page',
    routeLabel: 'Getting there',
    routeHint: 'The nearest town, the drive or the walk in',
    routePlaceholder: 'Nearest town, the drive or the walk in, where to park.',
    logisticsLabel: 'Tickets, hours and booking',
    logisticsHint: 'Opening hours, entry fees, tours',
    logisticsPlaceholder: 'Opening hours, entry fees, tours, the quiet time to go.',
    whyPlaceholder: 'What makes this one worth the journey.',
  },
};

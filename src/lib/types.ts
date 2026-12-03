export type PlaceStatus = 'wishlist' | 'visited';

/** Stored now so sharing and following can honour it later; nothing is shared yet. */
export type Visibility = 'private' | 'followers' | 'public';

export type CategoryId = 'backpacking' | 'hike' | 'city' | 'landmark' | 'nature' | 'other';

export interface TripPhoto {
  id: string;
  /** Where the image is kept; resolve it with `usePhotoUri`. */
  ref: string;
  width: number;
  height: number;
  caption: string;
}

/** One entry in a trip's day-by-day log. */
export interface TripDay {
  id: string;
  title: string;
  miles?: number;
  text: string;
}

/** What a planned stop is. Each kind of trip offers its own subset. */
export type StopKind = 'camp' | 'see' | 'side-trip' | 'eat' | 'stay' | 'do';

/** Somewhere a planned trip intends to stop: a camp, a sight, a restaurant. */
export interface PlanStop {
  id: string;
  kind: StopKind;
  name: string;
  note: string;
}

/** The plan for a trip not yet taken. Which parts are used depends on the kind of trip. */
export interface TripPlan {
  /** Planned distance and climb. Trail trips only. */
  miles?: number;
  gainFt?: number;
  trailhead: string;
  /** The route for a trail trip; how to get there or the shape of the visit otherwise. */
  route: string;
  /** Permits, tickets, bookings. */
  logistics: string;
  stops: PlanStop[];
  /** Pictures that make you want to go. */
  photos: TripPhoto[];
}

export interface Place {
  id: string;
  name: string;
  /** Human-readable area, for example "California, United States". */
  region: string;
  lat: number;
  lng: number;
  category: CategoryId;
  status: PlaceStatus;
  /** 1 to 5. On the wishlist: how much you want to go. Once visited: how good it was. */
  stars: number;
  /** Head-to-head rating that orders places sharing the same star count. */
  score: number;
  comparisons: number;
  /** Days the trip needs. Undefined means not decided yet. */
  daysNeeded?: number;
  /** Months (0 = January) when the place is at its best. Empty means any time. */
  bestMonths: number[];
  notes: string;
  visibility: Visibility;
  /** When you went: "YYYY", "YYYY-MM" or "YYYY-MM-DD". */
  visitedOn?: string;
  /** Radius of ground counted as seen around a visited place, until real tracks exist. */
  seenRadiusKm: number;

  // The trip report, written once you have been.
  distanceMiles?: number;
  daysOut?: number;
  elevationGainFt?: number;
  trailhead: string;
  /** Who you went with, as free text. */
  companions: string;
  story: string;
  days: TripDay[];
  photos: TripPhoto[];

  plan: TripPlan;
  createdAt: string;
  updatedAt: string;
}

export type PlaceDraft = Omit<Place, 'id' | 'score' | 'comparisons' | 'createdAt' | 'updatedAt'>;

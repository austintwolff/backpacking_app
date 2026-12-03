import type { IconName } from '@/components/icon';

import type { CategoryId } from './types';

export interface Category {
  id: CategoryId;
  label: string;
  icon: IconName;
  /** Default radius of ground counted as seen when a place of this kind is visited. */
  seenRadiusKm: number;
}

export const CATEGORIES: Category[] = [
  { id: 'backpacking', label: 'Backpacking', icon: 'backpacking', seenRadiusKm: 8 },
  { id: 'hike', label: 'Hike', icon: 'hike', seenRadiusKm: 3 },
  { id: 'city', label: 'City', icon: 'city', seenRadiusKm: 8 },
  { id: 'landmark', label: 'Landmark', icon: 'landmark', seenRadiusKm: 1 },
  { id: 'nature', label: 'Nature', icon: 'nature', seenRadiusKm: 3 },
  { id: 'other', label: 'Other', icon: 'pin', seenRadiusKm: 3 },
];

export function getCategory(id: CategoryId): Category {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}

export const SEEN_RADIUS_OPTIONS_KM = [1, 3, 8, 15, 30];

export const TRIP_LENGTHS: { days: number; label: string }[] = [
  { days: 1, label: 'Day' },
  { days: 2, label: 'Weekend' },
  { days: 3, label: '3 days' },
  { days: 5, label: '4–5 days' },
  { days: 7, label: 'Week' },
  { days: 10, label: '10 days' },
  { days: 14, label: '2+ weeks' },
];

export function tripLengthLabel(days: number | undefined): string | null {
  if (!days) return null;
  return TRIP_LENGTHS.find((t) => t.days === days)?.label ?? `${days} days`;
}

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

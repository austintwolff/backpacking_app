import type { Place } from './types';

export const INITIAL_SCORE = 1000;
const K = 32;

/** Standard Elo update for one "which would you rather" answer. */
export function scoresAfter(winner: number, loser: number): { winner: number; loser: number } {
  const expected = 1 / (1 + 10 ** ((loser - winner) / 400));
  const delta = K * (1 - expected);
  return { winner: winner + delta, loser: loser - delta };
}

/** Stars decide the tier; head-to-head answers decide the order inside a tier. */
export function rankWishlist(places: Place[]): Place[] {
  return places
    .filter((p) => p.status === 'wishlist')
    .sort(
      (a, b) =>
        b.stars - a.stars || b.score - a.score || a.createdAt.localeCompare(b.createdAt),
    );
}

export function pairKey(a: Place, b: Place): string {
  return [a.id, b.id].sort().join('|');
}

/**
 * Picks the next two places to compare. Only places with the same star count are paired,
 * because stars already settle the order between tiers. Returns null when no tier has two.
 */
export function pickPair(
  places: Place[],
  avoidKey: string | null,
  random: () => number = Math.random,
): [Place, Place] | null {
  const tiers = new Map<number, Place[]>();
  for (const p of places) {
    if (p.status !== 'wishlist') continue;
    tiers.set(p.stars, [...(tiers.get(p.stars) ?? []), p]);
  }
  const eligible = [...tiers.values()].filter((t) => t.length >= 2);
  if (eligible.length === 0) return null;

  // Work on the tier whose places have been compared the least.
  const average = (t: Place[]) => t.reduce((n, p) => n + p.comparisons, 0) / t.length;
  eligible.sort((a, b) => average(a) - average(b) || b[0].stars - a[0].stars);
  const tier = eligible[0];

  const fewest = Math.min(...tier.map((p) => p.comparisons));
  const starters = tier.filter((p) => p.comparisons === fewest);
  const first = starters[Math.floor(random() * starters.length)];

  // Prefer an opponent with a close score: those answers move the ranking most.
  const opponents = tier
    .filter((p) => p.id !== first.id)
    .sort((a, b) => Math.abs(a.score - first.score) - Math.abs(b.score - first.score));
  const fresh = opponents.filter((p) => pairKey(first, p) !== avoidKey);
  const pool = (fresh.length > 0 ? fresh : opponents).slice(0, 3);
  const second = pool[Math.floor(random() * pool.length)];

  return random() < 0.5 ? [first, second] : [second, first];
}

export interface TimeBudget {
  id: string;
  label: string;
  /** Longest trip that fits, in days. Null means no limit. */
  maxDays: number | null;
}

export const TIME_BUDGETS: TimeBudget[] = [
  { id: 'any', label: 'Any time', maxDays: null },
  { id: 'day', label: 'A day', maxDays: 1 },
  { id: 'weekend', label: 'A weekend', maxDays: 2 },
  { id: 'long-weekend', label: 'Long weekend', maxDays: 4 },
  { id: 'week', label: 'A week', maxDays: 7 },
  { id: 'two-weeks', label: 'Two weeks', maxDays: 14 },
];

export function fitsBudget(place: Place, budget: TimeBudget): boolean {
  if (budget.maxDays === null) return true;
  return place.daysNeeded !== undefined && place.daysNeeded <= budget.maxDays;
}

export function inSeason(place: Place, month: number): boolean {
  return place.bestMonths.length === 0 || place.bestMonths.includes(month);
}

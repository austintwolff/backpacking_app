import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { deletePhoto } from './photo-store';
import { INITIAL_SCORE, scoresAfter } from './ranking';
import type { Place, PlaceDraft, TripPlan } from './types';

export function emptyPlan(): TripPlan {
  return { trailhead: '', route: '', logistics: '', stops: [], photos: [] };
}

interface FocusRequest {
  placeId: string;
  /** Changes on every request so asking for the same place twice still moves the globe. */
  key: number;
}

export type GlobeShow = 'all' | 'wishlist' | 'visited';

interface PlacesState {
  places: Place[];
  /** Set by "Show on globe"; the globe flies there when it changes. Not persisted. */
  focus: FocusRequest | null;
  /** The place whose card is open on the globe. Not persisted. */
  selectedId: string | null;
  /** Which pins the globe draws. Not persisted. */
  show: GlobeShow;
  addPlace: (draft: PlaceDraft) => Place;
  updatePlace: (id: string, changes: Partial<PlaceDraft>) => void;
  removePlace: (id: string) => void;
  /** Records the answer to one "which would you rather" comparison. */
  recordComparison: (winnerId: string, loserId: string) => void;
  /** Flies the globe to a place, selects it, and makes sure its pin is not filtered out. */
  focusOn: (placeId: string) => void;
  select: (placeId: string | null) => void;
  setShow: (show: GlobeShow) => void;
}

/**
 * Everything is stored on the device for now. Ids are UUIDs and every record carries
 * updatedAt and visibility so the same records can sync to an account later.
 */
export const usePlaces = create<PlacesState>()(
  persist(
    (set) => ({
      places: [],
      focus: null,
      selectedId: null,
      show: 'all',

      addPlace: (draft) => {
        const now = new Date().toISOString();
        const place: Place = {
          ...draft,
          id: Crypto.randomUUID(),
          score: INITIAL_SCORE,
          comparisons: 0,
          createdAt: now,
          updatedAt: now,
        };
        set((s) => ({ places: [...s.places, place] }));
        return place;
      },

      updatePlace: (id, changes) =>
        set((s) => ({
          places: s.places.map((p) =>
            p.id === id ? { ...p, ...changes, updatedAt: new Date().toISOString() } : p,
          ),
        })),

      removePlace: (id) =>
        set((s) => {
          const removed = s.places.find((p) => p.id === id);
          [...(removed?.photos ?? []), ...(removed?.plan.photos ?? [])].forEach((photo) =>
            deletePhoto(photo.ref),
          );
          return {
            places: s.places.filter((p) => p.id !== id),
            focus: s.focus?.placeId === id ? null : s.focus,
            selectedId: s.selectedId === id ? null : s.selectedId,
          };
        }),

      recordComparison: (winnerId, loserId) =>
        set((s) => {
          const winner = s.places.find((p) => p.id === winnerId);
          const loser = s.places.find((p) => p.id === loserId);
          if (!winner || !loser) return s;
          const next = scoresAfter(winner.score, loser.score);
          const now = new Date().toISOString();
          return {
            places: s.places.map((p) => {
              if (p.id === winnerId) {
                return { ...p, score: next.winner, comparisons: p.comparisons + 1, updatedAt: now };
              }
              if (p.id === loserId) {
                return { ...p, score: next.loser, comparisons: p.comparisons + 1, updatedAt: now };
              }
              return p;
            }),
          };
        }),

      focusOn: (placeId) =>
        set({ focus: { placeId, key: Date.now() }, selectedId: placeId, show: 'all' }),
      select: (selectedId) => set({ selectedId }),
      setShow: (show) => set({ show }),
    }),
    {
      name: 'places-v1',
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      // Version 1 added the trip report fields; version 2 added the trip plan.
      migrate: (persisted) => {
        const state = persisted as { places?: Partial<Place>[] };
        return {
          places: (state.places ?? []).map((p) => ({
            trailhead: '',
            companions: '',
            story: '',
            days: [],
            photos: [],
            plan: emptyPlan(),
            ...p,
          })),
        } as Pick<PlacesState, 'places'>;
      },
      partialize: (s) => ({ places: s.places }),
    },
  ),
);

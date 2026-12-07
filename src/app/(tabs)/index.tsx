import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import GlobeDom, { type GlobeFocus, type GlobePlace } from '@/components/globe/globe-dom';
import { Icon } from '@/components/icon';
import { Segmented, Stars } from '@/components/ui';
import { BottomTabInset, Colors, MaxContentWidth, Radius, Shadow, Spacing } from '@/constants/theme';
import { getCategory, tripLengthLabel } from '@/lib/categories';
import { formatVisitedOn } from '@/lib/format';
import { usePlaces, type GlobeShow } from '@/lib/store';
import type { Place } from '@/lib/types';

const SHOW_OPTIONS: { value: GlobeShow; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'wishlist', label: 'Wishlist' },
  { value: 'visited', label: 'Been' },
];

/** Height of the segmented filter at the top of the globe. */
const FILTER_HEIGHT = 42;

/** Close enough to see the whole area counted as seen around the place. */
function focusZoom(place: Place): number {
  if (place.status !== 'visited') return place.category === 'landmark' ? 12 : 9;
  return Math.max(6, Math.min(13, 12.5 - Math.log2(Math.max(place.seenRadiusKm, 0.5))));
}

export default function GlobeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const places = usePlaces((s) => s.places);
  const focusRequest = usePlaces((s) => s.focus);
  const show = usePlaces((s) => s.show);
  const setShow = usePlaces((s) => s.setShow);
  const selectedId = usePlaces((s) => s.selectedId);
  const select = usePlaces((s) => s.select);

  const bottomInset = insets.bottom + BottomTabInset;
  const filterTop = insets.top + Spacing.two;
  const selected = places.find((p) => p.id === selectedId) ?? null;

  const globePlaces = useMemo<GlobePlace[]>(
    () =>
      places.map(({ id, name, lat, lng, status, stars, seenRadiusKm }) => ({
        id,
        name,
        lat,
        lng,
        status,
        stars,
        seenRadiusKm,
      })),
    [places],
  );

  const focus = useMemo<GlobeFocus | null>(() => {
    const place = focusRequest && places.find((p) => p.id === focusRequest.placeId);
    if (!focusRequest || !place) return null;
    return { lat: place.lat, lng: place.lng, zoom: focusZoom(place), key: focusRequest.key };
    // Only a new request should move the globe, not later edits to the place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusRequest]);

  return (
    <View style={styles.screen}>
      <GlobeDom
        places={globePlaces}
        show={show}
        selectedId={selected?.id ?? null}
        focus={focus}
        topInset={filterTop + FILTER_HEIGHT + Spacing.one}
        bottomInset={bottomInset}
        onSelect={async (id) => select(id)}
        onPickPoint={async (lat, lng) =>
          router.push({ pathname: '/place/new', params: { lat: String(lat), lng: String(lng) } })
        }
        dom={{
          style: styles.globe,
          scrollEnabled: false,
          bounces: false,
          overScrollMode: 'never',
        }}
      />

      <View pointerEvents="box-none" style={[styles.top, { top: filterTop }]}>
        <Segmented options={SHOW_OPTIONS} value={show} onChange={setShow} style={styles.filter} />
      </View>

      <View pointerEvents="box-none" style={[styles.bottom, { bottom: bottomInset + Spacing.two }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add a place"
          onPress={() => router.push('/place/new')}
          style={({ pressed }) => [styles.fab, pressed && styles.pressed]}>
          <Icon name="plus" size={26} color={Colors.onPrimary} />
        </Pressable>

        {selected ? (
          <SelectedCard place={selected} onPress={() => router.push(`/place/${selected.id}`)} />
        ) : places.length === 0 ? (
          <View style={styles.hint}>
            <Text style={styles.hintText}>
              Tap + to search for a place, or press and hold the globe to drop a pin.
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function SelectedCard({ place, onPress }: { place: Place; onPress: () => void }) {
  const category = getCategory(place.category);
  const visited = place.status === 'visited';
  const tint = visited ? Colors.been : Colors.green;
  const detail = visited ? formatVisitedOn(place.visitedOn) : tripLengthLabel(place.daysNeeded);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={[styles.cardBadge, { backgroundColor: `${tint}1F` }]}>
        <Icon name={category.icon} size={22} color={tint} />
      </View>
      <View style={styles.cardBody}>
        <Text numberOfLines={1} style={styles.cardName}>
          {place.name}
        </Text>
        <Text numberOfLines={1} style={styles.cardMeta}>
          {[visited ? 'Been' : 'Wishlist', place.region, detail].filter(Boolean).join(' · ')}
        </Text>
        <Stars value={place.stars} />
      </View>
      <Icon name="chevron" size={16} color={Colors.textTertiary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // The sky's colour, so nothing light flashes before the globe has drawn.
  screen: { flex: 1, backgroundColor: Colors.night },
  globe: { flex: 1, backgroundColor: Colors.night },
  pressed: { opacity: 0.8 },
  top: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: Spacing.three },
  filter: { width: '100%', maxWidth: 340, backgroundColor: 'rgba(235, 234, 227, 0.94)', boxShadow: Shadow.floating },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.three,
    gap: Spacing.three - 4,
    alignItems: 'center',
  },
  fab: {
    alignSelf: 'flex-end',
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    boxShadow: Shadow.floating,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - 4,
    width: '100%',
    maxWidth: MaxContentWidth - 200,
    padding: Spacing.three - 2,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.floating,
  },
  cardBadge: { width: 44, height: 44, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  cardBody: { flex: 1, gap: 3 },
  cardName: { color: Colors.text, fontSize: 17, fontWeight: '600' },
  cardMeta: { color: Colors.textSecondary, fontSize: 13 },
  hint: {
    width: '100%',
    maxWidth: MaxContentWidth - 200,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    boxShadow: Shadow.floating,
  },
  hintText: { color: Colors.textSecondary, fontSize: 14, lineHeight: 20, textAlign: 'center' },
});

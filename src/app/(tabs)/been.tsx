import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { PlaceRow } from '@/components/place-row';
import { TabHeader, tabScreenStyles, useTabInsets } from '@/components/tab-screen';
import { BigStats, type Stat } from '@/components/trip/ledger';
import { EmptyState } from '@/components/ui';
import { Colors, Radius, Shadow, Spacing } from '@/constants/theme';
import { formatCount, formatMiles } from '@/lib/format';
import { usePlaces } from '@/lib/store';

export default function BeenScreen() {
  const router = useRouter();
  const insets = useTabInsets();
  const places = usePlaces((s) => s.places);

  // Most recent visit first; places without a date go last, newest entry first.
  const visited = useMemo(
    () =>
      places
        .filter((p) => p.status === 'visited')
        .sort(
          (a, b) =>
            (b.visitedOn ?? '').localeCompare(a.visitedOn ?? '') || b.createdAt.localeCompare(a.createdAt),
        ),
    [places],
  );
  const countries = new Set(visited.map((p) => p.region.split(',').pop()?.trim()).filter(Boolean)).size;
  const subtitle = [
    visited.length === 1 ? '1 place' : `${visited.length} places`,
    countries > 0 ? (countries === 1 ? '1 country' : `${countries} countries`) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  // Lifetime totals from the trip reports, shown once any trip has numbers.
  const miles = visited.reduce((sum, p) => sum + (p.distanceMiles ?? 0), 0);
  const days = visited.reduce((sum, p) => sum + (p.daysOut ?? 0), 0);
  const gain = visited.reduce((sum, p) => sum + (p.elevationGainFt ?? 0), 0);
  const totals: Stat[] = [
    miles > 0 ? { value: formatMiles(miles), label: 'Miles' } : null,
    days > 0 ? { value: formatCount(days), label: days === 1 ? 'Day out' : 'Days out' } : null,
    gain > 0 ? { value: formatCount(gain), label: 'Feet gained' } : null,
  ].filter((s) => s !== null);

  const logVisit = () => router.push({ pathname: '/place/new', params: { status: 'visited' } });

  return (
    <FlatList
      style={tabScreenStyles.screen}
      contentContainerStyle={[tabScreenStyles.content, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      data={visited}
      keyExtractor={(place) => place.id}
      ListHeaderComponent={
        <View style={styles.header}>
          <TabHeader
            title="Been"
            subtitle={subtitle}
            action={
              visited.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Log a place you have been"
                  onPress={logVisit}
                  style={({ pressed }) => [styles.add, pressed && styles.pressed]}>
                  <Icon name="plus" size={22} color={Colors.onPrimary} />
                </Pressable>
              ) : null
            }
          />
          {totals.length > 0 ? (
            <View style={styles.totals}>
              <BigStats stats={totals} />
            </View>
          ) : null}
        </View>
      }
      renderItem={({ item }) => <PlaceRow place={item} onPress={() => router.push(`/place/${item.id}`)} />}
      ListEmptyComponent={
        <EmptyState
          icon="flag"
          illustrated
          title="No past adventures yet"
          body="Log the trips, cities and trails you have already done. Each one tints the ground you explored on the globe."
          action={{ label: 'Log a place', onPress: logVisit }}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: Spacing.two },
  totals: {
    marginTop: Spacing.two,
    paddingBottom: Spacing.three,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    boxShadow: Shadow.card,
  },
  pressed: { opacity: 0.7 },
  add: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.been,
  },
});

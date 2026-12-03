import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { PlaceRow } from '@/components/place-row';
import { TabHeader, tabScreenStyles, useTabInsets } from '@/components/tab-screen';
import { EmptyState } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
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

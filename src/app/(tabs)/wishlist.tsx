import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { PlaceRow } from '@/components/place-row';
import { TabHeader, tabScreenStyles, useTabInsets } from '@/components/tab-screen';
import { Chip, ChipRow, EmptyState } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { MONTHS } from '@/lib/categories';
import { TIME_BUDGETS, fitsBudget, inSeason, pickPair, rankWishlist } from '@/lib/ranking';
import { usePlaces } from '@/lib/store';

export default function WishlistScreen() {
  const router = useRouter();
  const insets = useTabInsets();
  const places = usePlaces((s) => s.places);
  const [budgetId, setBudgetId] = useState('any');
  const [seasonOnly, setSeasonOnly] = useState(false);

  const month = new Date().getMonth();
  const budget = TIME_BUDGETS.find((b) => b.id === budgetId) ?? TIME_BUDGETS[0];

  const ranked = useMemo(() => rankWishlist(places), [places]);
  const canCompare = useMemo(() => pickPair(places, null) !== null, [places]);
  // Rank is the position in the full wishlist, so it stays put while filters are on.
  const rows = ranked
    .map((place, index) => ({ place, rank: index + 1 }))
    .filter(({ place }) => fitsBudget(place, budget) && (!seasonOnly || inSeason(place, month)));
  const unsized = budget.maxDays === null ? 0 : ranked.filter((p) => p.daysNeeded === undefined).length;

  const header = (
    <View style={styles.header}>
      <TabHeader
        title="Wishlist"
        subtitle={ranked.length === 1 ? '1 place' : `${ranked.length} places`}
        action={
          canCompare ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/compare')}
              style={({ pressed }) => [styles.rankButton, pressed && styles.pressed]}>
              <Icon name="rank" size={18} color={Colors.onPrimary} />
              <Text style={styles.rankButtonText}>Rank</Text>
            </Pressable>
          ) : null
        }
      />
      {ranked.length > 0 ? (
        <>
          <Text style={styles.prompt}>I have…</Text>
          <ChipRow>
            {TIME_BUDGETS.map((b) => (
              <Chip key={b.id} label={b.label} selected={b.id === budgetId} onPress={() => setBudgetId(b.id)} />
            ))}
            <Chip
              icon="calendar"
              label={`Good in ${MONTHS[month]}`}
              selected={seasonOnly}
              onPress={() => setSeasonOnly((v) => !v)}
            />
          </ChipRow>
        </>
      ) : null}
    </View>
  );

  return (
    <FlatList
      style={tabScreenStyles.screen}
      contentContainerStyle={[tabScreenStyles.content, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      data={rows}
      keyExtractor={({ place }) => place.id}
      ListHeaderComponent={header}
      renderItem={({ item }) => (
        <PlaceRow place={item.place} rank={item.rank} onPress={() => router.push(`/place/${item.place.id}`)} />
      )}
      ListEmptyComponent={
        ranked.length === 0 ? (
          <EmptyState
            icon="star"
            illustrated
            title="Nowhere on the list yet"
            body="Add the places you keep dreaming about, give each one stars, and this becomes your ranked list of where to go next."
            action={{ label: 'Add a place', onPress: () => router.push('/place/new') }}
          />
        ) : (
          <EmptyState icon="clock" title="Nothing fits" body="No wishlist place matches these filters." />
        )
      }
      ListFooterComponent={
        unsized > 0 ? (
          <Text style={styles.footnote}>
            {unsized === 1
              ? '1 place has no trip length set, so it is hidden while a time filter is on.'
              : `${unsized} places have no trip length set, so they are hidden while a time filter is on.`}
          </Text>
        ) : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  header: { gap: Spacing.two, marginBottom: Spacing.two },
  pressed: { opacity: 0.7 },
  prompt: { color: Colors.textSecondary, fontSize: 14, fontWeight: '600', marginTop: Spacing.two },
  rankButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
  },
  rankButtonText: { color: Colors.onPrimary, fontSize: 15, fontWeight: '700' },
  footnote: { color: Colors.textTertiary, fontSize: 13, lineHeight: 18, marginTop: Spacing.three, textAlign: 'center' },
});

import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Button, EmptyState, Stars } from '@/components/ui';
import { Colors, Fonts, MaxContentWidth, Radius, Shadow, Spacing } from '@/constants/theme';
import { getCategory, tripLengthLabel } from '@/lib/categories';
import { tap } from '@/lib/haptics';
import { closeScreen } from '@/lib/navigation';
import { pairKey, pickPair } from '@/lib/ranking';
import { usePlaces } from '@/lib/store';
import type { Place } from '@/lib/types';

/** The two place ids on screen, or null when no star tier has two places to compare. */
type Pair = [string, string] | null;

function nextPair(places: Place[], avoidKey: string | null): Pair {
  const pair = pickPair(places, avoidKey);
  return pair ? [pair[0].id, pair[1].id] : null;
}

export default function CompareScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const places = usePlaces((s) => s.places);
  const recordComparison = usePlaces((s) => s.recordComparison);
  const [pairIds, setPairIds] = useState<Pair>(() => nextPair(places, null));
  const [answered, setAnswered] = useState(0);

  const a = pairIds && places.find((p) => p.id === pairIds[0]);
  const b = pairIds && places.find((p) => p.id === pairIds[1]);

  if (!a || !b) {
    return (
      <View style={styles.screen}>
        <EmptyState
          icon="rank"
          title="Nothing to compare"
          body="Head-to-head ranking sorts places that share a star rating. Give two wishlist places the same stars to compare them."
        />
      </View>
    );
  }

  const advance = () => setPairIds(nextPair(usePlaces.getState().places, pairKey(a, b)));

  const choose = (winner: Place, loser: Place) => {
    tap();
    recordComparison(winner.id, loser.id);
    setAnswered((n) => n + 1);
    advance();
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.four }]}>
      <Text style={styles.question}>Which would you rather do?</Text>
      <View style={styles.tier}>
        <Text style={styles.tierText}>Sorting your</Text>
        <Stars value={a.stars} />
        <Text style={styles.tierText}>places</Text>
      </View>

      <Option place={a} onPress={() => choose(a, b)} />
      <Text style={styles.or}>or</Text>
      <Option place={b} onPress={() => choose(b, a)} />

      <View style={styles.footer}>
        <Text style={styles.count}>
          {answered === 0 ? 'Tap the one you would pick.' : answered === 1 ? '1 answered' : `${answered} answered`}
        </Text>
        <View style={styles.footerButtons}>
          <Button kind="secondary" label="Skip" onPress={advance} style={styles.footerButton} />
          <Button label="Done" icon="check" onPress={() => closeScreen(router)} style={styles.footerButton} />
        </View>
      </View>
    </ScrollView>
  );
}

function Option({ place, onPress }: { place: Place; onPress: () => void }) {
  const category = getCategory(place.category);
  const meta = [place.region, tripLengthLabel(place.daysNeeded)].filter(Boolean).join(' · ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Rather do ${place.name}`}
      onPress={onPress}
      style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}>
      <View style={styles.optionBadge}>
        <Icon name={category.icon} size={26} color={Colors.green} />
      </View>
      <View style={styles.optionBody}>
        <Text numberOfLines={2} style={styles.optionName}>
          {place.name}
        </Text>
        {meta ? (
          <Text numberOfLines={1} style={styles.optionMeta}>
            {meta}
          </Text>
        ) : null}
        {place.notes ? (
          <Text numberOfLines={2} style={styles.optionNotes}>
            {place.notes}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.bg },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth - 120,
    alignSelf: 'center',
    padding: Spacing.three,
  },
  question: { color: Colors.text, fontFamily: Fonts.display, fontSize: 34, textAlign: 'center', marginTop: Spacing.three },
  tier: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: Spacing.two, marginBottom: Spacing.four },
  tierText: { color: Colors.textSecondary, fontSize: 14 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 120,
    padding: Spacing.three + 2,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    boxShadow: Shadow.card,
  },
  optionPressed: { borderColor: Colors.green, backgroundColor: Colors.greenSoft },
  optionBadge: {
    width: 52,
    height: 52,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.greenSoft,
  },
  optionBody: { flex: 1, gap: 4 },
  optionName: { color: Colors.text, fontSize: 20, fontWeight: '700' },
  optionMeta: { color: Colors.textSecondary, fontSize: 14 },
  optionNotes: { color: Colors.textTertiary, fontSize: 14, lineHeight: 19 },
  or: { color: Colors.textTertiary, fontSize: 14, fontWeight: '600', textAlign: 'center', marginVertical: Spacing.three - 4 },
  footer: { marginTop: Spacing.five, gap: Spacing.three },
  count: { color: Colors.textSecondary, fontSize: 14, textAlign: 'center' },
  footerButtons: { flexDirection: 'row', gap: Spacing.three - 4 },
  footerButton: { flex: 1 },
});

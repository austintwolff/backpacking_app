import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Shadow, Spacing } from '@/constants/theme';
import { getCategory, tripLengthLabel } from '@/lib/categories';
import { formatMiles, formatVisitedOn, plural } from '@/lib/format';
import type { Place } from '@/lib/types';

import { Icon } from './icon';
import { Stars } from './ui';

interface PlaceRowProps {
  place: Place;
  onPress: () => void;
  /** Position in the ranked wishlist, shown at the left edge. */
  rank?: number;
}

export function PlaceRow({ place, onPress, rank }: PlaceRowProps) {
  const category = getCategory(place.category);
  const visited = place.status === 'visited';
  const tint = visited ? Colors.been : Colors.green;
  const detail = visited
    ? [
        formatVisitedOn(place.visitedOn),
        place.distanceMiles ? `${formatMiles(place.distanceMiles)} mi` : null,
        place.daysOut ? plural(place.daysOut, 'day', 'days') : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : tripLengthLabel(place.daysNeeded);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {rank !== undefined ? <Text style={styles.rank}>{rank}</Text> : null}
      <View style={[styles.badge, { backgroundColor: `${tint}1F` }]}>
        <Icon name={category.icon} size={20} color={tint} />
      </View>
      <View style={styles.body}>
        <Text numberOfLines={1} style={styles.name}>
          {place.name}
        </Text>
        <Text numberOfLines={1} style={styles.meta}>
          {visited && detail ? detail : [place.region || category.label, detail].filter(Boolean).join(' · ')}
        </Text>
      </View>
      <Stars value={place.stars} />
      <Icon name="chevron" size={14} color={Colors.textTertiary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - 4,
    padding: Spacing.three - 4,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    boxShadow: Shadow.card,
  },
  pressed: { opacity: 0.7 },
  rank: {
    width: 22,
    color: Colors.textTertiary,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  badge: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, gap: 2 },
  name: { color: Colors.text, fontSize: 16, fontWeight: '600' },
  meta: { color: Colors.textSecondary, fontSize: 13 },
});

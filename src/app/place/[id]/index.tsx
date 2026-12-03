import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { BigStats, DoubleRule, Ledger, SectionBreak, type LedgerRow, type Stat } from '@/components/trip/ledger';
import { Print } from '@/components/trip/print';
import { Button, EmptyState, Stars } from '@/components/ui';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { MONTHS, getCategory, tripLengthLabel } from '@/lib/categories';
import { formatCount, formatMiles, formatVisitedOnLong } from '@/lib/format';
import { formatCoords } from '@/lib/geo';
import { closeScreen } from '@/lib/navigation';
import { usePlaces } from '@/lib/store';
import type { Place } from '@/lib/types';

/** Slight rotations cycled through the photos, so the prints look laid down by hand. */
const TILTS = [-1.3, 1.1, -0.7, 1.5];

/** Where a visited place falls in the order the trips were taken, starting from 1. */
function reportNumber(place: Place, places: Place[]): number {
  const visited = places
    .filter((p) => p.status === 'visited')
    .sort(
      (a, b) =>
        (a.visitedOn ?? '9999').localeCompare(b.visitedOn ?? '9999') || a.createdAt.localeCompare(b.createdAt),
    );
  return visited.findIndex((p) => p.id === place.id) + 1;
}

function bestMonthsLabel(months: number[]): string {
  if (months.length === 0) return 'Any time';
  return months.map((m) => MONTHS[m]).join(', ');
}

export default function TripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const places = usePlaces((s) => s.places);
  const focusOn = usePlaces((s) => s.focusOn);
  const place = places.find((p) => p.id === id);

  if (!place) {
    return (
      <View style={styles.screen}>
        <Stack.Screen options={{ title: '' }} />
        <EmptyState icon="pin" title="Place not found" body="It may have been deleted." />
      </View>
    );
  }

  const visited = place.status === 'visited';
  const edit = () => router.push(`/place/${place.id}/edit`);

  const stats: Stat[] = visited
    ? [
        place.distanceMiles ? { value: formatMiles(place.distanceMiles), label: 'Miles' } : null,
        place.daysOut ? { value: formatCount(place.daysOut), label: place.daysOut === 1 ? 'Day out' : 'Days out' } : null,
        place.elevationGainFt ? { value: formatCount(place.elevationGainFt), label: 'Feet gained' } : null,
      ].filter((s) => s !== null)
    : [];

  const pace =
    place.distanceMiles && place.daysOut && place.daysOut > 1
      ? `${formatMiles(place.distanceMiles / place.daysOut)} mi a day`
      : null;

  const rows: LedgerRow[] = (
    visited
      ? [
          ['Dates', formatVisitedOnLong(place.visitedOn)],
          ['Trailhead', place.trailhead],
          ['Party', place.companions],
          ['Pace', pace],
          ['Kind', getCategory(place.category).label],
          ['Position', formatCoords(place.lat, place.lng)],
        ]
      : [
          ['Trip length', tripLengthLabel(place.daysNeeded)],
          ['Best months', bestMonthsLabel(place.bestMonths)],
          ['Kind', getCategory(place.category).label],
          ['Position', formatCoords(place.lat, place.lng)],
        ]
  )
    .filter((row): row is [string, string] => Boolean(row[1]))
    .map(([label, value]) => ({ label, value }));

  const [cover, ...prints] = place.photos;
  const paragraphs = (visited ? place.story : place.notes)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const hasReport =
    stats.length > 0 || paragraphs.length > 0 || place.photos.length > 0 || place.days.length > 0;

  const kicker = visited
    ? `Trip report № ${String(reportNumber(place, places)).padStart(2, '0')}`
    : 'On the wishlist';
  const dateline = [place.region, visited ? formatVisitedOnLong(place.visitedOn) : null]
    .filter(Boolean)
    .join(' — ');

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.five }]}>
      <Stack.Screen
        options={{
          title: '',
          headerStyle: { backgroundColor: Colors.paper },
          // Native headers supply their own back button; the web header needs one.
          headerLeft:
            process.env.EXPO_OS === 'web'
              ? () => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Back"
                    hitSlop={10}
                    onPress={() => closeScreen(router)}
                    style={styles.headerButton}>
                    <Icon name="back" size={22} color={Colors.primary} />
                  </Pressable>
                )
              : undefined,
          headerRight: () => (
            <Pressable accessibilityRole="button" hitSlop={10} onPress={edit} style={styles.headerButton}>
              <Text style={styles.headerAction}>Edit</Text>
            </Pressable>
          ),
        }}
      />

      <View style={styles.masthead}>
        <Text style={[styles.kicker, { color: visited ? Colors.been : Colors.green }]}>{kicker}</Text>
        <Text accessibilityRole="header" style={styles.title}>
          {place.name}
        </Text>
        {dateline ? <Text style={styles.dateline}>{dateline}</Text> : null}
        <Stars value={place.stars} size={18} />
      </View>

      {cover ? (
        <View style={styles.cover}>
          <Print photo={cover} figure={1} />
        </View>
      ) : null}

      <DoubleRule />
      <BigStats stats={stats} />
      <Ledger rows={rows} />

      {paragraphs.length > 0 ? (
        <>
          <SectionBreak />
          {!visited ? <Text style={styles.heading}>Why I want to go</Text> : null}
          {paragraphs.map((paragraph, index) => (
            <Paragraph key={index} text={paragraph} lead={index === 0} />
          ))}
        </>
      ) : null}

      {prints.length > 0 ? (
        <View style={styles.prints}>
          {prints.map((photo, index) => (
            <Print
              key={photo.id}
              photo={photo}
              figure={index + 2}
              tilt={TILTS[index % TILTS.length]}
              taped={index % 2 === 0}
            />
          ))}
        </View>
      ) : null}

      {visited && place.days.length > 0 ? (
        <>
          <SectionBreak />
          <Text style={styles.heading}>Day by day</Text>
          <View style={styles.days}>
            {place.days.map((day, index) => (
              <View key={day.id} style={styles.day}>
                <View style={styles.dayMarker} />
                <View style={styles.dayHeader}>
                  <Text style={styles.dayNumber}>Day {index + 1}</Text>
                  {day.miles ? <Text style={styles.dayMiles}>{formatMiles(day.miles)} mi</Text> : null}
                </View>
                {day.title ? <Text style={styles.dayTitle}>{day.title}</Text> : null}
                {day.text ? <Text style={styles.dayText}>{day.text}</Text> : null}
              </View>
            ))}
          </View>
        </>
      ) : null}

      {visited && place.notes ? (
        <View style={styles.aside}>
          <Text style={styles.asideLabel}>Notes</Text>
          <Text style={styles.asideText}>{place.notes}</Text>
        </View>
      ) : null}

      {visited && !hasReport ? (
        <View style={styles.prompt}>
          <Text style={styles.promptTitle}>No trip report yet</Text>
          <Text style={styles.promptBody}>
            Add the miles, the days, your photos and the story, and this page becomes the record of the trip.
          </Text>
          <Button icon="edit" label="Write the trip report" onPress={edit} style={styles.promptButton} />
        </View>
      ) : null}

      {visited && hasReport ? <Text style={styles.end}>— end of report —</Text> : null}

      <View style={styles.actions}>
        {!visited ? (
          <Button
            icon="flag"
            label="I went. Write the trip report"
            onPress={() => router.push({ pathname: '/place/[id]/edit', params: { id: place.id, went: '1' } })}
          />
        ) : null}
        <Button
          kind="secondary"
          icon="globe"
          label="Show on globe"
          onPress={() => {
            focusOn(place.id);
            router.dismissTo('/');
          }}
        />
      </View>
    </ScrollView>
  );
}

/** A paragraph of the story. The opening paragraph starts with a few words in capitals. */
function Paragraph({ text, lead }: { text: string; lead: boolean }) {
  if (!lead) return <Text style={styles.body}>{text}</Text>;
  const words = text.split(' ');
  const opening = words.slice(0, 3).join(' ');
  const rest = words.slice(3).join(' ');
  return (
    <Text style={styles.body}>
      <Text style={styles.leadIn}>{opening}</Text>
      {rest ? ` ${rest}` : ''}
    </Text>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.paper },
  content: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    paddingHorizontal: Spacing.four - 4,
    paddingTop: Spacing.two,
  },
  headerButton: { paddingHorizontal: process.env.EXPO_OS === 'web' ? 16 : 4 },
  headerAction: { color: Colors.primary, fontSize: 17, fontWeight: '500' },
  masthead: { alignItems: 'center', gap: Spacing.two },
  kicker: {
    fontFamily: Fonts.mono,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2.4,
    textTransform: 'uppercase',
  },
  title: {
    color: Colors.text,
    fontFamily: Fonts.display,
    fontSize: 52,
    lineHeight: 54,
    textAlign: 'center',
  },
  dateline: {
    color: Colors.textSecondary,
    fontFamily: Fonts.displayItalic,
    fontSize: 20,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 2,
  },
  cover: { marginTop: Spacing.four },
  heading: {
    color: Colors.text,
    fontFamily: Fonts.display,
    fontSize: 32,
    lineHeight: 36,
    marginBottom: Spacing.three,
  },
  body: {
    color: Colors.text,
    fontFamily: Fonts.serif,
    fontSize: 18,
    lineHeight: 30,
    marginBottom: Spacing.three + 2,
  },
  leadIn: { fontSize: 14, fontWeight: '700', letterSpacing: 1.6, textTransform: 'uppercase' },
  prints: { gap: Spacing.five + 4, marginTop: Spacing.four, paddingHorizontal: Spacing.two },
  days: { marginLeft: 5, borderLeftWidth: 1.5, borderLeftColor: Colors.rule },
  day: { paddingLeft: Spacing.four - 4, paddingBottom: Spacing.four, gap: 4 },
  dayMarker: {
    position: 'absolute',
    left: -6.5,
    top: 4,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: Colors.paper,
    borderWidth: 2.5,
    borderColor: Colors.green,
  },
  dayHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  dayNumber: {
    color: Colors.green,
    fontFamily: Fonts.mono,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  dayMiles: { color: Colors.textSecondary, fontFamily: Fonts.mono, fontSize: 13 },
  dayTitle: { color: Colors.text, fontFamily: Fonts.display, fontSize: 25, lineHeight: 29 },
  dayText: { color: Colors.text, fontFamily: Fonts.serif, fontSize: 17, lineHeight: 28 },
  aside: {
    marginTop: Spacing.four,
    paddingVertical: Spacing.three - 2,
    paddingHorizontal: Spacing.three,
    borderLeftWidth: 3,
    borderLeftColor: Colors.star,
    backgroundColor: '#F3F0E4',
    gap: 6,
  },
  asideLabel: {
    color: Colors.textSecondary,
    fontFamily: Fonts.mono,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  asideText: { color: Colors.text, fontFamily: Fonts.mono, fontSize: 14, lineHeight: 22 },
  prompt: {
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.five,
    padding: Spacing.four,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  promptTitle: { color: Colors.text, fontFamily: Fonts.display, fontSize: 28 },
  promptBody: { color: Colors.textSecondary, fontSize: 15, lineHeight: 21, textAlign: 'center', maxWidth: 340 },
  promptButton: { marginTop: Spacing.two, alignSelf: 'stretch' },
  end: {
    color: Colors.textTertiary,
    fontFamily: Fonts.mono,
    fontSize: 12,
    letterSpacing: 1.5,
    textAlign: 'center',
    marginTop: Spacing.five,
  },
  actions: { gap: Spacing.three - 4, marginTop: Spacing.five },
});

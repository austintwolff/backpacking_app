import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { getCategory } from '@/lib/categories';
import { formatCount, formatMiles, formatVisitedOnLong } from '@/lib/format';
import { formatCoords } from '@/lib/geo';
import type { Place } from '@/lib/types';

import { BigStats, DoubleRule, Ledger, SectionBreak, ledgerRows, type Stat } from './ledger';
import { Aside, EndMark, Heading, Masthead, PrintStack, Prose, TripShell, tripType } from './parts';
import { Print } from './print';
import { Timeline, TimelineEntry } from './timeline';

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

interface TripReportProps {
  place: Place;
  /** Every place, to number this report among the trips taken. */
  places: Place[];
  /** Buttons shown at the foot of the page. */
  actions: React.ReactNode;
}

/** A trip you have taken, written up the way the old trip-report sites did it. */
export function TripReport({ place, places, actions }: TripReportProps) {
  const router = useRouter();
  const edit = () => router.push(`/place/${place.id}/edit`);

  const stats: Stat[] = [
    place.distanceMiles ? { value: formatMiles(place.distanceMiles), label: 'Miles' } : null,
    place.daysOut ? { value: formatCount(place.daysOut), label: place.daysOut === 1 ? 'Day out' : 'Days out' } : null,
    place.elevationGainFt ? { value: formatCount(place.elevationGainFt), label: 'Feet gained' } : null,
  ].filter((s) => s !== null);

  const pace =
    place.distanceMiles && place.daysOut && place.daysOut > 1
      ? `${formatMiles(place.distanceMiles / place.daysOut)} mi a day`
      : null;

  const rows = ledgerRows([
    ['Dates', formatVisitedOnLong(place.visitedOn)],
    ['Trailhead', place.trailhead],
    ['Party', place.companions],
    ['Pace', pace],
    ['Kind', getCategory(place.category).label],
    ['Position', formatCoords(place.lat, place.lng)],
  ]);

  const [cover, ...prints] = place.photos;
  const hasReport =
    stats.length > 0 || place.story !== '' || place.photos.length > 0 || place.days.length > 0;

  return (
    <TripShell onEdit={edit}>
      <Masthead
        tone="report"
        kicker={`Trip report № ${String(reportNumber(place, places)).padStart(2, '0')}`}
        title={place.name}
        dateline={[place.region, formatVisitedOnLong(place.visitedOn)].filter(Boolean).join(' — ')}
        stars={place.stars}
      />

      {cover ? (
        <View style={styles.cover}>
          <Print photo={cover} figure={1} />
        </View>
      ) : null}

      <DoubleRule />
      <BigStats stats={stats} />
      <Ledger rows={rows} />

      {place.story ? (
        <>
          <SectionBreak />
          <Prose text={place.story} leadIn />
        </>
      ) : null}

      <PrintStack photos={prints} firstFigure={2} />

      {place.days.length > 0 ? (
        <>
          <SectionBreak />
          <Heading>Day by day</Heading>
          <Timeline>
            {place.days.map((day, index) => (
              <TimelineEntry key={day.id}>
                <View style={styles.dayHeader}>
                  <Text style={[tripType.tag, { color: Colors.green }]}>Day {index + 1}</Text>
                  {day.miles ? <Text style={tripType.meta}>{formatMiles(day.miles)} mi</Text> : null}
                </View>
                {day.title ? <Text style={tripType.itemTitle}>{day.title}</Text> : null}
                {day.text ? <Text style={tripType.itemText}>{day.text}</Text> : null}
              </TimelineEntry>
            ))}
          </Timeline>
        </>
      ) : null}

      {place.notes ? <Aside label="Notes" text={place.notes} /> : null}

      {hasReport ? (
        <EndMark>end of report</EndMark>
      ) : (
        <View style={styles.prompt}>
          <Text style={styles.promptTitle}>No trip report yet</Text>
          <Text style={styles.promptBody}>
            Add the miles, the days, your photos and the story, and this page becomes the record of the trip.
          </Text>
          <Button icon="edit" label="Write the trip report" onPress={edit} style={styles.promptButton} />
        </View>
      )}

      <View style={styles.actions}>{actions}</View>
    </TripShell>
  );
}

const styles = StyleSheet.create({
  cover: { marginTop: Spacing.four },
  dayHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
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
  actions: { gap: Spacing.three - 4, marginTop: Spacing.five },
});

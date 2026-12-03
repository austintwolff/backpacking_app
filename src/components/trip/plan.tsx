import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { MONTHS, getCategory, tripLengthLabel } from '@/lib/categories';
import { formatCount, formatMiles } from '@/lib/format';
import { formatCoords } from '@/lib/geo';
import { STOP_KINDS, TRIP_KINDS, tripKindOf } from '@/lib/trip-kinds';
import type { Place, PlanStop, StopKind } from '@/lib/types';

import { BigStats, DoubleRule, Ledger, SectionBreak, ledgerRows, type Stat } from './ledger';
import { Aside, EndMark, Heading, Masthead, PrintStack, Prose, TripShell, tripType } from './parts';
import { Print } from './print';
import { Timeline, TimelineEntry } from './timeline';

/** How each kind of stop is marked on a route. Camps are filled: they are where you stop for the night. */
const STOP_MARKS: Partial<Record<StopKind, { color: string; filled: boolean }>> = {
  camp: { color: Colors.green, filled: true },
  see: { color: Colors.star, filled: true },
  'side-trip': { color: Colors.textTertiary, filled: false },
};

interface TripPlanProps {
  place: Place;
  /** Buttons shown at the foot of the page. */
  actions: React.ReactNode;
}

/**
 * A trip not yet taken. The page follows the kind of trip: a trail trip is laid out as a
 * route in order, a city trip or a destination as lists of what to see, eat and do.
 */
export function TripPlan({ place, actions }: TripPlanProps) {
  const router = useRouter();
  const edit = () => router.push(`/place/${place.id}/edit`);
  const kind = TRIP_KINDS[tripKindOf(place.category)];
  const { plan } = place;

  const stats: Stat[] = kind.onFoot
    ? [
        plan.miles ? { value: formatMiles(plan.miles), label: 'Miles' } : null,
        plan.gainFt ? { value: formatCount(plan.gainFt), label: 'Feet to climb' } : null,
      ].filter((s) => s !== null)
    : [];

  const rows = ledgerRows([
    ['Trip length', tripLengthLabel(place.daysNeeded)],
    ['Best months', place.bestMonths.length === 0 ? 'Any time' : place.bestMonths.map((m) => MONTHS[m]).join(', ')],
    ['Trailhead', kind.onFoot ? plan.trailhead : null],
    ['Kind', getCategory(place.category).label],
    ['Position', formatCoords(place.lat, place.lng)],
  ]);

  const [cover, ...prints] = plan.photos;
  const hasPlan =
    place.notes !== '' ||
    plan.route !== '' ||
    plan.logistics !== '' ||
    plan.stops.length > 0 ||
    plan.photos.length > 0 ||
    stats.length > 0;

  return (
    <TripShell onEdit={edit}>
      <Masthead
        tone="plan"
        kicker={`On the wishlist · ${kind.label}`}
        title={place.name}
        dateline={place.region}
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

      {place.notes ? (
        <>
          <SectionBreak />
          <Heading>Why I want to go</Heading>
          <Prose text={place.notes} leadIn />
        </>
      ) : null}

      <PrintStack photos={prints} firstFigure={2} />

      {plan.route ? (
        <>
          <SectionBreak />
          <Heading>{kind.routeLabel}</Heading>
          <Prose text={plan.route} />
        </>
      ) : null}

      {plan.stops.length > 0 ? (
        kind.ordered ? (
          <Route stops={plan.stops} heading={kind.stopsLabel} separated={plan.route === ''} />
        ) : (
          <Lists stops={plan.stops} order={kind.stopKinds} />
        )
      ) : null}

      {plan.logistics ? <Aside label={kind.logisticsLabel} text={plan.logistics} /> : null}

      {hasPlan ? (
        <EndMark>to be continued</EndMark>
      ) : (
        <View style={styles.prompt}>
          <Text style={styles.promptTitle}>No plan yet</Text>
          <Text style={styles.promptBody}>{kind.summary}</Text>
          <Button icon="edit" label="Plan this trip" onPress={edit} style={styles.promptButton} />
        </View>
      )}

      <View style={styles.actions}>{actions}</View>
    </TripShell>
  );
}

/** Stops drawn as a route down the page, in the order they will be reached. */
function Route({ stops, heading, separated }: { stops: PlanStop[]; heading: string; separated: boolean }) {
  return (
    <>
      {separated ? <SectionBreak /> : <View style={styles.gap} />}
      <Heading>{heading}</Heading>
      <Timeline>
        {stops.map((stop) => {
          const mark = STOP_MARKS[stop.kind] ?? { color: Colors.green, filled: false };
          return (
            <TimelineEntry key={stop.id} color={mark.color} filled={mark.filled}>
              <Text style={[tripType.tag, { color: Colors.textSecondary }]}>{STOP_KINDS[stop.kind].label}</Text>
              {stop.name ? <Text style={tripType.itemTitle}>{stop.name}</Text> : null}
              {stop.note ? <Text style={tripType.itemText}>{stop.note}</Text> : null}
            </TimelineEntry>
          );
        })}
      </Timeline>
    </>
  );
}

/** Stops grouped by what they are, each group a checklist waiting to be ticked off. */
function Lists({ stops, order }: { stops: PlanStop[]; order: StopKind[] }) {
  // The trip kind's own stop kinds first, then any left over from before the kind was changed.
  const kinds = [...order, ...new Set(stops.map((s) => s.kind).filter((k) => !order.includes(k)))];
  const groups = kinds
    .map((stopKind) => ({ stopKind, group: stops.filter((s) => s.kind === stopKind) }))
    .filter(({ group }) => group.length > 0);
  return groups.map(({ stopKind, group }, index) => {
    return (
      <View key={stopKind}>
        {/* One break sets the lists apart from the prose; between lists a gap is enough. */}
        {index === 0 ? <SectionBreak /> : <View style={styles.listGap} />}
        <Heading>{STOP_KINDS[stopKind].heading}</Heading>
        <View style={styles.list}>
          {group.map((stop) => (
            <View key={stop.id} style={styles.item}>
              <View style={styles.box} />
              <View style={styles.itemBody}>
                {stop.name ? <Text style={styles.itemName}>{stop.name}</Text> : null}
                {stop.note ? <Text style={styles.itemNote}>{stop.note}</Text> : null}
              </View>
            </View>
          ))}
        </View>
      </View>
    );
  });
}

const styles = StyleSheet.create({
  cover: { marginTop: Spacing.four },
  gap: { height: Spacing.four },
  listGap: { height: Spacing.five },
  list: { gap: Spacing.three },
  item: { flexDirection: 'row', gap: Spacing.three - 2 },
  box: {
    width: 16,
    height: 16,
    marginTop: 6,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: Colors.textTertiary,
    backgroundColor: Colors.surface,
  },
  itemBody: { flex: 1, gap: 2 },
  itemName: { color: Colors.text, fontFamily: Fonts.serif, fontSize: 19, lineHeight: 28, fontWeight: '700' },
  itemNote: { color: Colors.textSecondary, fontFamily: Fonts.serif, fontSize: 16, lineHeight: 25, fontStyle: 'italic' },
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

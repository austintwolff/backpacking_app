import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import {
  CATEGORIES,
  MONTHS,
  SEEN_RADIUS_OPTIONS_KM,
  TRIP_LENGTHS,
  getCategory,
} from '@/lib/categories';
import { parsePositive } from '@/lib/format';
import { formatCoords } from '@/lib/geo';
import { describePoint, searchPlaces, type PlaceMatch } from '@/lib/geocode';
import { success } from '@/lib/haptics';
import { closeScreen } from '@/lib/navigation';
import { deletePhoto } from '@/lib/photo-store';
import { usePlaces } from '@/lib/store';
import { TRIP_KINDS, tripKindOf } from '@/lib/trip-kinds';
import type { CategoryId, Place, PlaceStatus, TripPhoto, Visibility } from '@/lib/types';

import { Icon } from './icon';
import { TripPlanFields, type PlanDraft } from './trip-plan-fields';
import { TripReportFields, type ReportDraft } from './trip-report-fields';
import { Button, Chip, ChipWrap, Input, SectionLabel, Segmented, Stars } from './ui';

interface PlaceFormProps {
  /** The place being edited. Omit to add a new one. */
  place?: Place;
  initialStatus?: PlaceStatus;
  /** A point dropped on the globe; skips the search step. */
  pickedPoint?: { lat: number; lng: number };
  /** Opens an existing wishlist place already switched to "Been there". */
  markVisited?: boolean;
}

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

function planDraft(place: Place | undefined): PlanDraft {
  return {
    miles: place?.plan.miles?.toString() ?? '',
    gain: place?.plan.gainFt?.toString() ?? '',
    trailhead: place?.plan.trailhead ?? '',
    route: place?.plan.route ?? '',
    logistics: place?.plan.logistics ?? '',
    stops: place?.plan.stops ?? [],
    photos: place?.plan.photos ?? [],
  };
}

/**
 * The report as first shown in the form. When a wishlist place is being ticked off, the
 * planned miles, climb and trailhead are offered as a starting point to correct.
 */
function reportDraft(place: Place | undefined, fromPlan: boolean): ReportDraft {
  const plan = fromPlan ? place?.plan : undefined;
  return {
    distance: (place?.distanceMiles ?? plan?.miles)?.toString() ?? '',
    daysOut: place?.daysOut?.toString() ?? '',
    gain: (place?.elevationGainFt ?? plan?.gainFt)?.toString() ?? '',
    trailhead: place?.trailhead || plan?.trailhead || '',
    companions: place?.companions ?? '',
    story: place?.story ?? '',
    days: (place?.days ?? []).map((d) => ({ ...d, miles: d.miles?.toString() ?? '' })),
    photos: place?.photos ?? [],
  };
}

interface Location {
  lat: number;
  lng: number;
  region: string;
}

const STATUS_OPTIONS: { value: PlaceStatus; label: string }[] = [
  { value: 'wishlist', label: 'Want to go' },
  { value: 'visited', label: 'Been there' },
];

const VISIBILITY_OPTIONS: { value: Visibility; label: string }[] = [
  { value: 'private', label: 'Only me' },
  { value: 'followers', label: 'Followers' },
  { value: 'public', label: 'Everyone' },
];

const VISITED_ON = /^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/;

function confirmDelete(name: string, onConfirm: () => void) {
  const message = `Delete ${name}? This cannot be undone.`;
  if (process.env.EXPO_OS === 'web') {
    if (window.confirm(message)) onConfirm();
    return;
  }
  Alert.alert('Delete place', message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: onConfirm },
  ]);
}

export function PlaceForm({ place, initialStatus = 'wishlist', pickedPoint, markVisited }: PlaceFormProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const addPlace = usePlaces((s) => s.addPlace);
  const updatePlace = usePlaces((s) => s.updatePlace);
  const removePlace = usePlaces((s) => s.removePlace);
  const focusOn = usePlaces((s) => s.focusOn);

  const [location, setLocation] = useState<Location | null>(
    place
      ? { lat: place.lat, lng: place.lng, region: place.region }
      : pickedPoint
        ? { ...pickedPoint, region: '' }
        : null,
  );
  const [name, setName] = useState(place?.name ?? '');
  const [status, setStatus] = useState<PlaceStatus>(
    markVisited ? 'visited' : (place?.status ?? initialStatus),
  );
  const [category, setCategory] = useState<CategoryId>(place?.category ?? 'other');
  const [stars, setStars] = useState(place?.stars ?? 3);
  const [daysNeeded, setDaysNeeded] = useState(place?.daysNeeded);
  const [bestMonths, setBestMonths] = useState(place?.bestMonths ?? []);
  const [visitedOn, setVisitedOn] = useState(place?.visitedOn ?? (markVisited ? currentMonth() : ''));
  const [report, setReport] = useState(() => reportDraft(place, Boolean(markVisited)));
  const [plan, setPlan] = useState(() => planDraft(place));
  // Null means "use the default for the category".
  const [seenRadiusKm, setSeenRadiusKm] = useState<number | null>(
    place?.status === 'visited' ? place.seenRadiusKm : null,
  );
  const [notes, setNotes] = useState(place?.notes ?? '');
  const [visibility, setVisibility] = useState<Visibility>(place?.visibility ?? 'private');

  const [query, setQuery] = useState('');
  const [search, setSearch] = useState<
    { state: 'idle' } | { state: 'loading' } | { state: 'error' } | { state: 'done'; matches: PlaceMatch[] }
  >({ state: 'idle' });
  const request = useRef<AbortController | null>(null);
  const nameEdited = useRef(false);
  // Photos copied into the app during this edit, so closing without saving can remove them.
  const session = useRef({ imported: [] as TripPhoto[], saved: false });

  useEffect(() => {
    const current = session.current;
    return () => {
      if (!current.saved) current.imported.forEach((photo) => deletePhoto(photo.ref));
    };
  }, []);

  // Name a pin dropped on the globe, unless the user has already typed a name.
  useEffect(() => {
    if (place || !pickedPoint) return;
    const controller = new AbortController();
    describePoint(pickedPoint.lat, pickedPoint.lng, controller.signal)
      .then((match) => {
        if (!match) return;
        setLocation({ lat: match.lat, lng: match.lng, region: match.region });
        setCategory(match.category);
        if (!nameEdited.current) setName(match.name);
      })
      .catch(() => {
        // The pin still works without a suggested name.
      });
    return () => controller.abort();
    // The picked point is fixed for the lifetime of the screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => request.current?.abort(), []);

  const runSearch = async () => {
    const text = query.trim();
    if (!text) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setSearch({ state: 'loading' });
    try {
      const matches = await searchPlaces(text, controller.signal);
      if (!controller.signal.aborted) setSearch({ state: 'done', matches });
    } catch {
      if (!controller.signal.aborted) setSearch({ state: 'error' });
    }
  };

  const choose = (match: PlaceMatch) => {
    setLocation({ lat: match.lat, lng: match.lng, region: match.region });
    setName(match.name);
    setCategory(match.category);
  };

  const changeStatus = (next: PlaceStatus) => {
    setStatus(next);
    // Ticking off a wishlist place most likely happened just now.
    if (next === 'visited' && place?.status === 'wishlist' && !visitedOn) {
      setVisitedOn(currentMonth());
    }
  };

  const visited = status === 'visited';
  const tint = visited ? Colors.been : Colors.primary;
  const radius = seenRadiusKm ?? getCategory(category).seenRadiusKm;
  const visitedOnValid = !visitedOn || VISITED_ON.test(visitedOn);
  const canSave = location !== null && name.trim().length > 0 && (!visited || visitedOnValid);

  const save = () => {
    if (!location || !canSave) return;
    const draft = {
      name: name.trim(),
      region: location.region,
      lat: location.lat,
      lng: location.lng,
      category,
      status,
      stars,
      daysNeeded,
      bestMonths,
      notes: notes.trim(),
      visibility,
      visitedOn: visited && visitedOn ? visitedOn : undefined,
      seenRadiusKm: radius,
      distanceMiles: parsePositive(report.distance),
      daysOut: parsePositive(report.daysOut),
      elevationGainFt: parsePositive(report.gain),
      trailhead: report.trailhead.trim(),
      companions: report.companions.trim(),
      story: report.story.trim(),
      days: report.days
        .filter((d) => d.title.trim() || d.text.trim() || d.miles.trim())
        .map((d) => ({ id: d.id, title: d.title.trim(), miles: parsePositive(d.miles), text: d.text.trim() })),
      photos: report.photos,
      plan: {
        miles: parsePositive(plan.miles),
        gainFt: parsePositive(plan.gain),
        trailhead: plan.trailhead.trim(),
        route: plan.route.trim(),
        logistics: plan.logistics.trim(),
        stops: plan.stops
          .filter((s) => s.name.trim() || s.note.trim())
          .map((s) => ({ ...s, name: s.name.trim(), note: s.note.trim() })),
        photos: plan.photos,
      },
    };
    // Remove the files of photos that were taken off the page, whenever they were added.
    const kept = new Set([...report.photos, ...plan.photos].map((p) => p.id));
    [...(place?.photos ?? []), ...(place?.plan.photos ?? []), ...session.current.imported]
      .filter((p) => !kept.has(p.id))
      .forEach((p) => deletePhoto(p.ref));
    session.current.saved = true;
    if (place) {
      updatePlace(place.id, draft);
    } else {
      focusOn(addPlace(draft).id);
    }
    success();
    closeScreen(router);
  };

  if (!location) {
    return (
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.four }]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        <View style={styles.searchBox}>
          <Icon name="search" size={18} color={Colors.textSecondary} />
          <TextInput
            autoFocus
            accessibilityLabel="Search for a place"
            style={styles.searchInput}
            placeholder="Dusy Basin, Kyoto, Sagrada Família…"
            placeholderTextColor={Colors.textTertiary}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={runSearch}
            returnKeyType="search"
            autoCorrect={false}
          />
        </View>
        <Button label="Search" icon="search" onPress={runSearch} disabled={!query.trim()} />

        {search.state === 'loading' ? <ActivityIndicator color={Colors.primary} style={styles.status} /> : null}
        {search.state === 'error' ? (
          <Text style={styles.statusText}>Search did not go through. Check your connection and try again.</Text>
        ) : null}
        {search.state === 'done' && search.matches.length === 0 ? (
          <Text style={styles.statusText}>
            No places found. Try another spelling, or press and hold the globe to drop a pin on the exact spot.
          </Text>
        ) : null}
        {search.state === 'done'
          ? search.matches.map((match) => (
              <Pressable
                key={match.key}
                accessibilityRole="button"
                onPress={() => choose(match)}
                style={({ pressed }) => [styles.match, pressed && styles.pressed]}>
                <Icon name={getCategory(match.category).icon} size={20} color={Colors.textSecondary} />
                <View style={styles.matchBody}>
                  <Text numberOfLines={1} style={styles.matchName}>
                    {match.name}
                  </Text>
                  {match.region ? (
                    <Text numberOfLines={1} style={styles.matchRegion}>
                      {match.region}
                    </Text>
                  ) : null}
                </View>
                <Icon name="chevron" size={14} color={Colors.textTertiary} />
              </Pressable>
            ))
          : null}
        {search.state === 'idle' ? (
          <Text style={styles.statusText}>
            Search by name, or go back and press and hold the globe to drop a pin anywhere.
          </Text>
        ) : null}
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.four }]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <View style={styles.location}>
        <Icon name="pin" size={20} color={tint} />
        <View style={styles.matchBody}>
          <Text numberOfLines={1} style={styles.matchName}>
            {location.region || 'Dropped pin'}
          </Text>
          <Text style={styles.matchRegion}>{formatCoords(location.lat, location.lng)}</Text>
        </View>
        {!place && !pickedPoint ? (
          <Pressable accessibilityRole="button" hitSlop={10} onPress={() => setLocation(null)}>
            <Text style={styles.link}>Change</Text>
          </Pressable>
        ) : null}
      </View>

      <SectionLabel>Name</SectionLabel>
      <Input
        label="Name"
        placeholder="What do you call this place?"
        value={name}
        onChangeText={(text) => {
          nameEdited.current = true;
          setName(text);
        }}
      />

      <Segmented
        options={STATUS_OPTIONS}
        value={status}
        onChange={changeStatus}
        tint={(value) => (value === 'visited' ? Colors.been : Colors.primary)}
        style={styles.statusToggle}
      />

      <SectionLabel>{visited ? 'How good was it?' : 'How much do you want to go?'}</SectionLabel>
      <Stars value={stars} size={36} onChange={setStars} />

      <SectionLabel>Kind of place</SectionLabel>
      <ChipWrap>
        {CATEGORIES.map((c) => (
          <Chip
            key={c.id}
            icon={c.icon}
            label={c.label}
            tint={tint}
            selected={c.id === category}
            onPress={() => setCategory(c.id)}
          />
        ))}
      </ChipWrap>

      {visited ? (
        <>
          <SectionLabel hint="Year, or year and month">When did you go?</SectionLabel>
          <Input
            label="When did you go"
            invalid={!visitedOnValid}
            placeholder="2024-07"
            value={visitedOn}
            onChangeText={setVisitedOn}
            keyboardType="numbers-and-punctuation"
            autoCorrect={false}
          />
          {!visitedOnValid ? (
            <Text style={styles.error}>Use a year like 2024, or a year and month like 2024-07.</Text>
          ) : null}

          <SectionLabel hint="Tinted on the globe">How far did you explore?</SectionLabel>
          <ChipWrap>
            {SEEN_RADIUS_OPTIONS_KM.map((km) => (
              <Chip
                key={km}
                label={`${km} km`}
                tint={tint}
                selected={km === radius}
                onPress={() => setSeenRadiusKm(km)}
              />
            ))}
          </ChipWrap>

          <TripReportFields
            value={report}
            onChange={(changes) => setReport((r) => ({ ...r, ...changes }))}
            onPhotoImported={(photo) => session.current.imported.push(photo)}
          />
        </>
      ) : (
        <>
          <SectionLabel hint="Powers the “I have a weekend” filter">How long does it need?</SectionLabel>
          <ChipWrap>
            {TRIP_LENGTHS.map((t) => (
              <Chip
                key={t.days}
                label={t.label}
                selected={t.days === daysNeeded}
                onPress={() => setDaysNeeded(t.days === daysNeeded ? undefined : t.days)}
              />
            ))}
          </ChipWrap>

          <SectionLabel hint="Leave empty for any time">Best months</SectionLabel>
          <ChipWrap>
            {MONTHS.map((label, month) => (
              <Chip
                key={label}
                label={label}
                selected={bestMonths.includes(month)}
                onPress={() =>
                  setBestMonths((months) =>
                    months.includes(month) ? months.filter((m) => m !== month) : [...months, month].sort((a, b) => a - b),
                  )
                }
              />
            ))}
          </ChipWrap>

          <TripPlanFields
            kind={TRIP_KINDS[tripKindOf(category)]}
            value={plan}
            onChange={(changes) => setPlan((p) => ({ ...p, ...changes }))}
            why={notes}
            onWhyChange={setNotes}
            onPhotoImported={(photo) => session.current.imported.push(photo)}
          />
        </>
      )}

      {visited ? (
        <>
          <SectionLabel hint="Shown as a side note on the trip page">Notes</SectionLabel>
          <Input
            label="Notes"
            size="notes"
            placeholder="Permits, gear, what to remember for next time…"
            value={notes}
            onChangeText={setNotes}
          />
        </>
      ) : null}

      <SectionLabel hint="Applies once sharing exists">Who can see this</SectionLabel>
      <Segmented options={VISIBILITY_OPTIONS} value={visibility} onChange={setVisibility} />

      <View style={styles.actions}>
        <Button label={place ? 'Save changes' : 'Save place'} icon="check" onPress={save} disabled={!canSave} />
        {place ? (
          <Button
            kind="danger"
            icon="trash"
            label="Delete"
            onPress={() =>
              confirmDelete(place.name, () => {
                // The edit keeps nothing: drop any photos added before deleting.
                session.current.imported.forEach((photo) => deletePhoto(photo.ref));
                session.current.saved = true;
                removePlace(place.id);
                // Leave both this form and the trip page that opened it.
                if (router.canDismiss()) {
                  router.dismissAll();
                } else {
                  router.replace('/');
                }
              })
            }
          />
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.bg },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.three,
  },
  pressed: { opacity: 0.7 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    height: 50,
    paddingHorizontal: Spacing.three,
    marginBottom: Spacing.three - 4,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: { flex: 1, height: '100%', color: Colors.text, fontSize: 16 },
  status: { marginTop: Spacing.five },
  statusText: {
    color: Colors.textSecondary,
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: Spacing.four,
    paddingHorizontal: Spacing.three,
  },
  match: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - 4,
    padding: Spacing.three - 2,
    marginTop: Spacing.two,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  matchBody: { flex: 1, gap: 2 },
  matchName: { color: Colors.text, fontSize: 16, fontWeight: '600' },
  matchRegion: { color: Colors.textSecondary, fontSize: 13 },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - 4,
    padding: Spacing.three - 2,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  link: { color: Colors.primary, fontSize: 15, fontWeight: '600' },
  error: { color: Colors.danger, fontSize: 13, marginTop: 6 },
  statusToggle: { marginTop: Spacing.four },
  actions: { gap: Spacing.three - 4, marginTop: Spacing.five },
});

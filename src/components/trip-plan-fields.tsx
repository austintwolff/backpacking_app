import * as Crypto from 'expo-crypto';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { STOP_KINDS, type TripKindInfo } from '@/lib/trip-kinds';
import type { PlanStop, StopKind, TripPhoto } from '@/lib/types';

import { Icon } from './icon';
import { PhotoListEditor } from './photo-list-editor';
import { FieldLabel, OptionalSections, type OptionalSection } from './optional-sections';
import { Chip, ChipWrap, Input } from './ui';

/** The trip plan while it is being edited. Numbers stay as typed text until saved. */
export interface PlanDraft {
  miles: string;
  gain: string;
  trailhead: string;
  route: string;
  logistics: string;
  stops: PlanStop[];
  photos: TripPhoto[];
}

interface TripPlanFieldsProps {
  /** Decides which fields appear and how they are worded. */
  kind: TripKindInfo;
  value: PlanDraft;
  onChange: (changes: Partial<PlanDraft>) => void;
  /** "Why I want to go" is the place's notes, edited here so the plan reads top to bottom. */
  why: string;
  onWhyChange: (why: string) => void;
  onPhotoImported: (photo: TripPhoto) => void;
}

export function TripPlanFields({ kind, value, onChange, why, onWhyChange, onPhotoImported }: TripPlanFieldsProps) {
  const updateStop = (id: string, changes: Partial<PlanStop>) =>
    onChange({ stops: value.stops.map((s) => (s.id === id ? { ...s, ...changes } : s)) });

  const moveStop = (index: number, by: -1 | 1) => {
    const stops = [...value.stops];
    const [stop] = stops.splice(index, 1);
    stops.splice(index + by, 0, stop);
    onChange({ stops });
  };

  const addStop = (stopKind: StopKind) =>
    onChange({ stops: [...value.stops, { id: Crypto.randomUUID(), kind: stopKind, name: '', note: '' }] });

  const stops = (
    <>
      {value.stops.map((stop, index) => {
        const info = STOP_KINDS[stop.kind];
        return (
          <View key={stop.id} style={styles.stop}>
            <View style={styles.stopHeader}>
              <Text style={styles.stopKind}>{info.label}</Text>
              <View style={styles.stopActions}>
                {index > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Move stop ${index + 1} up`}
                    hitSlop={8}
                    onPress={() => moveStop(index, -1)}>
                    <Icon name="up" size={18} color={Colors.textSecondary} />
                  </Pressable>
                ) : null}
                {index < value.stops.length - 1 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Move stop ${index + 1} down`}
                    hitSlop={8}
                    onPress={() => moveStop(index, 1)}>
                    <Icon name="down" size={18} color={Colors.textSecondary} />
                  </Pressable>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove stop ${index + 1}`}
                  hitSlop={8}
                  onPress={() => onChange({ stops: value.stops.filter((s) => s.id !== stop.id) })}>
                  <Icon name="close" size={18} color={Colors.textSecondary} />
                </Pressable>
              </View>
            </View>
            <Input
              label={`Stop ${index + 1} name`}
              placeholder={info.namePlaceholder}
              value={stop.name}
              onChangeText={(name) => updateStop(stop.id, { name })}
            />
            <Input
              label={`Stop ${index + 1} note`}
              placeholder={info.notePlaceholder}
              value={stop.note}
              onChangeText={(note) => updateStop(stop.id, { note })}
            />
          </View>
        );
      })}
      <ChipWrap>
        {kind.stopKinds.map((stopKind) => (
          <Chip
            key={stopKind}
            icon="plus"
            label={STOP_KINDS[stopKind].label}
            selected={false}
            onPress={() => addStop(stopKind)}
          />
        ))}
      </ChipWrap>
    </>
  );

  const sections: OptionalSection[] = [
    {
      id: 'why',
      label: 'Why I want to go',
      hint: 'What draws you to it',
      filled: why.trim() !== '',
      clear: () => onWhyChange(''),
      content: (
        <Input
          label="Why I want to go"
          size="story"
          placeholder={kind.whyPlaceholder}
          value={why}
          onChangeText={onWhyChange}
        />
      ),
    },
    {
      id: 'photos',
      label: 'Photos',
      hint: 'The pictures that made you want to go',
      filled: value.photos.length > 0,
      clear: () => onChange({ photos: [] }),
      content: (
        <PhotoListEditor
          photos={value.photos}
          onChange={(photos) => onChange({ photos })}
          onPhotoImported={onPhotoImported}
          captionPlaceholder="What it shows, where you found it"
        />
      ),
    },
    // Miles, climb and a trailhead only make sense on foot.
    ...(kind.onFoot
      ? [
          {
            id: 'numbers',
            label: 'Distance and climb',
            hint: 'Planned miles, feet to climb, trailhead',
            filled: value.miles.trim() !== '' || value.gain.trim() !== '' || value.trailhead.trim() !== '',
            clear: () => onChange({ miles: '', gain: '', trailhead: '' }),
            content: (
              <View style={styles.fields}>
                <View style={styles.numbers}>
                  <View style={styles.number}>
                    <FieldLabel>Miles</FieldLabel>
                    <Input
                      label="Planned miles"
                      placeholder="24"
                      keyboardType="decimal-pad"
                      value={value.miles}
                      onChangeText={(miles) => onChange({ miles })}
                    />
                  </View>
                  <View style={styles.number}>
                    <FieldLabel>Feet to climb</FieldLabel>
                    <Input
                      label="Feet to climb"
                      placeholder="5,400"
                      keyboardType="number-pad"
                      value={value.gain}
                      onChangeText={(gain) => onChange({ gain })}
                    />
                  </View>
                </View>
                <View>
                  <FieldLabel>Trailhead</FieldLabel>
                  <Input
                    label="Planned trailhead"
                    placeholder="South Lake"
                    value={value.trailhead}
                    onChangeText={(trailhead) => onChange({ trailhead })}
                  />
                </View>
              </View>
            ),
          },
        ]
      : []),
    {
      id: 'route',
      label: kind.routeLabel,
      hint: kind.routeHint,
      filled: value.route.trim() !== '',
      clear: () => onChange({ route: '' }),
      content: (
        <Input
          label={kind.routeLabel}
          size="notes"
          placeholder={kind.routePlaceholder}
          value={value.route}
          onChangeText={(route) => onChange({ route })}
        />
      ),
    },
    {
      id: 'stops',
      label: kind.stopsLabel,
      hint: kind.stopsSummary,
      note: kind.stopsHint,
      filled: value.stops.length > 0,
      clear: () => onChange({ stops: [] }),
      content: stops,
    },
    {
      id: 'logistics',
      label: kind.logisticsLabel,
      hint: kind.logisticsHint,
      filled: value.logistics.trim() !== '',
      clear: () => onChange({ logistics: '' }),
      content: (
        <Input
          label={kind.logisticsLabel}
          size="notes"
          placeholder={kind.logisticsPlaceholder}
          value={value.logistics}
          onChangeText={(logistics) => onChange({ logistics })}
        />
      ),
    },
  ];

  return (
    <View>
      <View style={styles.heading}>
        <Text style={styles.kicker}>Trip plan · {kind.label}</Text>
        <Text style={styles.headingText}>
          Keep it to a name, or build it out. Add only the parts you want.
        </Text>
      </View>
      {/* Keyed by kind: a different kind of trip has different parts, so start the list afresh. */}
      <OptionalSections key={kind.label} addTitle="Add to the plan" sections={sections} />
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    marginTop: Spacing.five,
    paddingTop: Spacing.four,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: Spacing.one,
  },
  kicker: {
    color: Colors.green,
    fontFamily: Fonts.mono,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  headingText: { color: Colors.textSecondary, fontSize: 14, lineHeight: 20 },
  fields: { gap: Spacing.three - 4 },
  numbers: { flexDirection: 'row', gap: Spacing.three - 4 },
  number: { flex: 1 },
  stop: {
    gap: Spacing.two,
    padding: Spacing.three - 4,
    marginBottom: Spacing.two,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceMuted,
  },
  stopHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stopKind: {
    color: Colors.textSecondary,
    fontFamily: Fonts.mono,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  stopActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
});

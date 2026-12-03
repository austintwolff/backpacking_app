import * as Crypto from 'expo-crypto';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import type { TripPhoto } from '@/lib/types';

import { Icon } from './icon';
import { PhotoListEditor } from './photo-list-editor';
import { FieldLabel, OptionalSections, type OptionalSection } from './optional-sections';
import { Button, Input } from './ui';

/** A day-log entry while it is being edited: miles stay as typed text until saved. */
export interface DayDraft {
  id: string;
  title: string;
  miles: string;
  text: string;
}

/** The trip report while it is being edited. Numbers stay as typed text until saved. */
export interface ReportDraft {
  distance: string;
  daysOut: string;
  gain: string;
  trailhead: string;
  companions: string;
  story: string;
  days: DayDraft[];
  photos: TripPhoto[];
}

interface TripReportFieldsProps {
  value: ReportDraft;
  onChange: (changes: Partial<ReportDraft>) => void;
  /** The place's notes, shown as a side note on the trip page. */
  notes: string;
  onNotesChange: (notes: string) => void;
  /** Called with each photo copied into the app, so an abandoned edit can remove it again. */
  onPhotoImported: (photo: TripPhoto) => void;
}

export function TripReportFields({ value, onChange, notes, onNotesChange, onPhotoImported }: TripReportFieldsProps) {
  const updateDay = (id: string, changes: Partial<DayDraft>) =>
    onChange({ days: value.days.map((d) => (d.id === id ? { ...d, ...changes } : d)) });

  const addDay = () =>
    onChange({ days: [...value.days, { id: Crypto.randomUUID(), title: '', miles: '', text: '' }] });

  const sections: OptionalSection[] = [
    {
      id: 'numbers',
      label: 'The numbers',
      hint: 'Miles, days out, feet gained',
      filled: value.distance.trim() !== '' || value.daysOut.trim() !== '' || value.gain.trim() !== '',
      clear: () => onChange({ distance: '', daysOut: '', gain: '' }),
      content: (
        <View style={styles.numbers}>
          <View style={styles.number}>
            <FieldLabel>Miles</FieldLabel>
            <Input
              label="Miles"
              placeholder="38.4"
              keyboardType="decimal-pad"
              value={value.distance}
              onChangeText={(distance) => onChange({ distance })}
            />
          </View>
          <View style={styles.number}>
            <FieldLabel>Days out</FieldLabel>
            <Input
              label="Days out"
              placeholder="4"
              keyboardType="number-pad"
              value={value.daysOut}
              onChangeText={(daysOut) => onChange({ daysOut })}
            />
          </View>
          <View style={styles.number}>
            <FieldLabel>Feet gained</FieldLabel>
            <Input
              label="Feet gained"
              placeholder="7,200"
              keyboardType="number-pad"
              value={value.gain}
              onChangeText={(gain) => onChange({ gain })}
            />
          </View>
        </View>
      ),
    },
    {
      id: 'party',
      label: 'Start and party',
      hint: 'Where you set out from, who went',
      filled: value.trailhead.trim() !== '' || value.companions.trim() !== '',
      clear: () => onChange({ trailhead: '', companions: '' }),
      content: (
        <View style={styles.fields}>
          <View>
            <FieldLabel>Trailhead or starting point</FieldLabel>
            <Input
              label="Trailhead or starting point"
              placeholder="South Lake"
              value={value.trailhead}
              onChangeText={(trailhead) => onChange({ trailhead })}
            />
          </View>
          <View>
            <FieldLabel>Who went</FieldLabel>
            <Input
              label="Who went"
              placeholder="Solo, or the names of your crew"
              value={value.companions}
              onChangeText={(companions) => onChange({ companions })}
            />
          </View>
        </View>
      ),
    },
    {
      id: 'story',
      label: 'The story',
      hint: 'How it went, in your own words',
      filled: value.story.trim() !== '',
      clear: () => onChange({ story: '' }),
      content: (
        <Input
          label="The story"
          size="story"
          placeholder="How it went. The weather, the passes, the lake you had to yourself, what you would do differently."
          value={value.story}
          onChangeText={(story) => onChange({ story })}
        />
      ),
    },
    {
      id: 'photos',
      label: 'Photos',
      hint: 'Shown as prints on the trip page',
      note: 'Appear on the trip page in this order',
      filled: value.photos.length > 0,
      clear: () => onChange({ photos: [] }),
      content: (
        <PhotoListEditor
          photos={value.photos}
          onChange={(photos) => onChange({ photos })}
          onPhotoImported={onPhotoImported}
        />
      ),
    },
    {
      id: 'days',
      label: 'Day by day',
      hint: 'A short entry for each day out',
      filled: value.days.length > 0,
      clear: () => onChange({ days: [] }),
      // Open with day one ready to write.
      onAdd: value.days.length === 0 ? addDay : undefined,
      content: (
        <>
          {value.days.map((day, index) => (
            <View key={day.id} style={styles.day}>
              <View style={styles.dayHeader}>
                <Text style={styles.dayNumber}>Day {index + 1}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove day ${index + 1}`}
                  hitSlop={10}
                  onPress={() => onChange({ days: value.days.filter((d) => d.id !== day.id) })}>
                  <Icon name="close" size={18} color={Colors.textSecondary} />
                </Pressable>
              </View>
              <View style={styles.dayTitleRow}>
                <Input
                  label={`Day ${index + 1} title`}
                  placeholder="South Lake to Dusy Basin"
                  value={day.title}
                  onChangeText={(title) => updateDay(day.id, { title })}
                  style={styles.dayTitle}
                />
                <Input
                  label={`Day ${index + 1} miles`}
                  placeholder="mi"
                  keyboardType="decimal-pad"
                  value={day.miles}
                  onChangeText={(miles) => updateDay(day.id, { miles })}
                  style={styles.dayMiles}
                />
              </View>
              <Input
                label={`Day ${index + 1} notes`}
                size="notes"
                placeholder="What happened that day"
                value={day.text}
                onChangeText={(text) => updateDay(day.id, { text })}
              />
            </View>
          ))}
          <Button
            kind="secondary"
            icon="plus"
            label={value.days.length === 0 ? 'Add a day' : `Add day ${value.days.length + 1}`}
            onPress={addDay}
          />
        </>
      ),
    },
    {
      id: 'notes',
      label: 'Notes',
      hint: 'A side note: permits, gear, next time',
      filled: notes.trim() !== '',
      clear: () => onNotesChange(''),
      content: (
        <Input
          label="Notes"
          size="notes"
          placeholder="Permits, gear, what to remember for next time…"
          value={notes}
          onChangeText={onNotesChange}
        />
      ),
    },
  ];

  return (
    <View>
      <View style={styles.heading}>
        <Text style={styles.kicker}>Trip report</Text>
        <Text style={styles.headingText}>
          Tick it off and leave it there, or write it up. Add only the parts you want.
        </Text>
      </View>
      <OptionalSections addTitle="Add to the report" sections={sections} />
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
  day: {
    gap: Spacing.two,
    padding: Spacing.three - 4,
    marginBottom: Spacing.two,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceMuted,
  },
  dayHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dayNumber: {
    color: Colors.textSecondary,
    fontFamily: Fonts.mono,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  dayTitleRow: { flexDirection: 'row', gap: Spacing.two },
  // minWidth lets the input shrink on the web, where text inputs keep an intrinsic width.
  dayTitle: { flex: 1, minWidth: 0 },
  dayMiles: { width: 72, textAlign: 'center', paddingHorizontal: Spacing.two },
});

import * as Crypto from 'expo-crypto';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { importPhoto, usePhotoUri } from '@/lib/photo-store';
import type { TripPhoto } from '@/lib/types';

import { Icon } from './icon';
import { Button, Input, SectionLabel } from './ui';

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
  /** Called with each photo copied into the app, so an abandoned edit can remove it again. */
  onPhotoImported: (photo: TripPhoto) => void;
}

export function TripReportFields({ value, onChange, onPhotoImported }: TripReportFieldsProps) {
  const [importing, setImporting] = useState(false);
  const [photoError, setPhotoError] = useState(false);

  const addPhotos = async () => {
    setPhotoError(false);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 12,
      quality: 1,
    });
    if (result.canceled) return;
    setImporting(true);
    const added: TripPhoto[] = [];
    try {
      for (const asset of result.assets) {
        const stored = await importPhoto(asset);
        const photo = { id: Crypto.randomUUID(), caption: '', ...stored };
        added.push(photo);
        onPhotoImported(photo);
      }
    } catch {
      setPhotoError(true);
    }
    setImporting(false);
    if (added.length > 0) onChange({ photos: [...value.photos, ...added] });
  };

  const updatePhoto = (id: string, caption: string) =>
    onChange({ photos: value.photos.map((p) => (p.id === id ? { ...p, caption } : p)) });

  const updateDay = (id: string, changes: Partial<DayDraft>) =>
    onChange({ days: value.days.map((d) => (d.id === id ? { ...d, ...changes } : d)) });

  return (
    <View>
      <View style={styles.heading}>
        <Text style={styles.kicker}>Trip report</Text>
        <Text style={styles.headingText}>Everything below is optional. Fill in what you remember.</Text>
      </View>

      <View style={styles.numbers}>
        <View style={styles.number}>
          <SectionLabel>Miles</SectionLabel>
          <Input
            label="Miles"
            placeholder="38.4"
            keyboardType="decimal-pad"
            value={value.distance}
            onChangeText={(distance) => onChange({ distance })}
          />
        </View>
        <View style={styles.number}>
          <SectionLabel>Days out</SectionLabel>
          <Input
            label="Days out"
            placeholder="4"
            keyboardType="number-pad"
            value={value.daysOut}
            onChangeText={(daysOut) => onChange({ daysOut })}
          />
        </View>
        <View style={styles.number}>
          <SectionLabel>Feet gained</SectionLabel>
          <Input
            label="Feet gained"
            placeholder="7,200"
            keyboardType="number-pad"
            value={value.gain}
            onChangeText={(gain) => onChange({ gain })}
          />
        </View>
      </View>

      <SectionLabel>Trailhead or starting point</SectionLabel>
      <Input
        label="Trailhead or starting point"
        placeholder="South Lake"
        value={value.trailhead}
        onChangeText={(trailhead) => onChange({ trailhead })}
      />

      <SectionLabel>Who went</SectionLabel>
      <Input
        label="Who went"
        placeholder="Solo, or the names of your crew"
        value={value.companions}
        onChangeText={(companions) => onChange({ companions })}
      />

      <SectionLabel>The story</SectionLabel>
      <Input
        label="The story"
        size="story"
        placeholder="How it went. The weather, the passes, the lake you had to yourself, what you would do differently."
        value={value.story}
        onChangeText={(story) => onChange({ story })}
      />

      <SectionLabel hint="Appear on the trip page in this order">Photos</SectionLabel>
      {value.photos.map((photo, index) => (
        <PhotoRow
          key={photo.id}
          photo={photo}
          number={index + 1}
          onCaption={(caption) => updatePhoto(photo.id, caption)}
          onRemove={() => onChange({ photos: value.photos.filter((p) => p.id !== photo.id) })}
        />
      ))}
      {importing ? <ActivityIndicator color={Colors.primary} style={styles.importing} /> : null}
      {photoError ? <Text style={styles.error}>A photo could not be added. Try again with a JPEG or PNG.</Text> : null}
      <Button kind="secondary" icon="photo" label="Add photos" onPress={addPhotos} disabled={importing} />

      <SectionLabel hint="One entry per day on the trail">Day by day</SectionLabel>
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
        onPress={() =>
          onChange({ days: [...value.days, { id: Crypto.randomUUID(), title: '', miles: '', text: '' }] })
        }
      />
    </View>
  );
}

interface PhotoRowProps {
  photo: TripPhoto;
  number: number;
  onCaption: (caption: string) => void;
  onRemove: () => void;
}

function PhotoRow({ photo, number, onCaption, onRemove }: PhotoRowProps) {
  const uri = usePhotoUri(photo.ref);
  return (
    <View style={styles.photo}>
      <Image source={uri ? { uri } : null} style={styles.thumbnail} contentFit="cover" accessible={false} />
      <Input
        label={`Caption for photo ${number}`}
        placeholder="Caption"
        value={photo.caption}
        onChangeText={onCaption}
        style={styles.caption}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remove photo ${number}`}
        hitSlop={10}
        onPress={onRemove}>
        <Icon name="close" size={18} color={Colors.textSecondary} />
      </Pressable>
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
  headingText: { color: Colors.textSecondary, fontSize: 14 },
  numbers: { flexDirection: 'row', gap: Spacing.three - 4 },
  number: { flex: 1 },
  importing: { marginVertical: Spacing.three },
  error: { color: Colors.danger, fontSize: 13, marginBottom: Spacing.two },
  photo: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three - 4, marginBottom: Spacing.two },
  thumbnail: { width: 56, height: 56, borderRadius: Radius.sm, backgroundColor: Colors.surfaceMuted },
  // minWidth lets the input shrink on the web, where text inputs keep an intrinsic width.
  caption: { flex: 1, minWidth: 0 },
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
  dayTitle: { flex: 1, minWidth: 0 },
  dayMiles: { width: 72, textAlign: 'center', paddingHorizontal: Spacing.two },
});

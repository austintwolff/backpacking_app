import * as Crypto from 'expo-crypto';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';
import { importPhoto, usePhotoUri } from '@/lib/photo-store';
import type { TripPhoto } from '@/lib/types';

import { Icon } from './icon';
import { Button, Input } from './ui';

interface PhotoListEditorProps {
  photos: TripPhoto[];
  onChange: (photos: TripPhoto[]) => void;
  /** Called with each photo copied into the app, so an abandoned edit can remove it again. */
  onPhotoImported: (photo: TripPhoto) => void;
  captionPlaceholder?: string;
}

/** Pick photos from the library, caption them, and remove them. */
export function PhotoListEditor({
  photos,
  onChange,
  onPhotoImported,
  captionPlaceholder = 'Caption',
}: PhotoListEditorProps) {
  const [importing, setImporting] = useState(false);
  const [failed, setFailed] = useState(false);

  const addPhotos = async () => {
    setFailed(false);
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
      setFailed(true);
    }
    setImporting(false);
    if (added.length > 0) onChange([...photos, ...added]);
  };

  return (
    <View>
      {photos.map((photo, index) => (
        <PhotoRow
          key={photo.id}
          photo={photo}
          number={index + 1}
          placeholder={captionPlaceholder}
          onCaption={(caption) => onChange(photos.map((p) => (p.id === photo.id ? { ...p, caption } : p)))}
          onRemove={() => onChange(photos.filter((p) => p.id !== photo.id))}
        />
      ))}
      {importing ? <ActivityIndicator color={Colors.primary} style={styles.importing} /> : null}
      {failed ? <Text style={styles.error}>A photo could not be added. Try again with a JPEG or PNG.</Text> : null}
      <Button kind="secondary" icon="photo" label="Add photos" onPress={addPhotos} disabled={importing} />
    </View>
  );
}

interface PhotoRowProps {
  photo: TripPhoto;
  number: number;
  placeholder: string;
  onCaption: (caption: string) => void;
  onRemove: () => void;
}

function PhotoRow({ photo, number, placeholder, onCaption, onRemove }: PhotoRowProps) {
  const uri = usePhotoUri(photo.ref);
  return (
    <View style={styles.photo}>
      <Image source={uri ? { uri } : null} style={styles.thumbnail} contentFit="cover" accessible={false} />
      <Input
        label={`Caption for photo ${number}`}
        placeholder={placeholder}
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
  importing: { marginVertical: Spacing.three },
  error: { color: Colors.danger, fontSize: 13, marginBottom: Spacing.two },
  photo: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three - 4, marginBottom: Spacing.two },
  thumbnail: { width: 56, height: 56, borderRadius: Radius.sm, backgroundColor: Colors.surfaceMuted },
  // minWidth lets the input shrink on the web, where text inputs keep an intrinsic width.
  caption: { flex: 1, minWidth: 0 },
});

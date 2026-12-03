import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Spacing } from '@/constants/theme';
import { usePhotoUri } from '@/lib/photo-store';
import type { TripPhoto } from '@/lib/types';

interface PrintProps {
  photo: TripPhoto;
  /** Figure number shown under the photo, counted through the whole report. */
  figure: number;
  /** Degrees of rotation, as if the print were laid on the page by hand. */
  tilt?: number;
  /** A strip of tape across the top edge. */
  taped?: boolean;
}

/** A trip photo presented as a paper print: white border, soft shadow, caption underneath. */
export function Print({ photo, figure, tilt = 0, taped }: PrintProps) {
  const uri = usePhotoUri(photo.ref);
  // Panoramas and tall phone shots are cropped to a shape that sits well in the column.
  const ratio = Math.min(1.9, Math.max(0.75, photo.width / photo.height));

  return (
    <View style={[styles.print, ratio < 1 && styles.portrait, { transform: [{ rotate: `${tilt}deg` }] }]}>
      {taped ? <View style={styles.tape} /> : null}
      <Image
        source={uri ? { uri } : null}
        style={[styles.image, { aspectRatio: ratio }]}
        contentFit="cover"
        transition={150}
        accessibilityLabel={photo.caption || `Photo ${figure}`}
      />
      <View style={styles.captionRow}>
        <Text style={styles.figure}>Fig. {figure}</Text>
        {photo.caption ? <Text style={styles.caption}>{photo.caption}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  print: {
    alignSelf: 'center',
    width: '100%',
    padding: 10,
    paddingBottom: 12,
    backgroundColor: Colors.surface,
    borderRadius: 3,
    boxShadow: '0 1px 2px rgba(22, 38, 29, 0.10), 0 10px 28px rgba(22, 38, 29, 0.14)',
  },
  portrait: { maxWidth: 400 },
  tape: {
    position: 'absolute',
    top: -11,
    alignSelf: 'center',
    width: 92,
    height: 24,
    zIndex: 1,
    backgroundColor: 'rgba(237, 181, 34, 0.62)',
    transform: [{ rotate: '-2.5deg' }],
  },
  image: { width: '100%', backgroundColor: Colors.surfaceMuted, borderRadius: 1 },
  captionRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.two + 2,
    paddingTop: 10,
    paddingHorizontal: 2,
  },
  figure: {
    color: Colors.textTertiary,
    fontFamily: Fonts.mono,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  caption: {
    flex: 1,
    color: Colors.textSecondary,
    fontFamily: Fonts.displayItalic,
    fontSize: 18,
    lineHeight: 22,
  },
});

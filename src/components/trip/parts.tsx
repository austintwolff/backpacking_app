import { Stack, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Stars } from '@/components/ui';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { closeScreen } from '@/lib/navigation';
import type { TripPhoto } from '@/lib/types';

import { Print } from './print';

/** Building blocks shared by the trip report (places you have been) and the trip plan (wishlist). */

interface TripShellProps {
  onEdit: () => void;
  children: ReactNode;
}

/** The paper page a trip is written on, with Back and Edit in the header. */
export function TripShell({ onEdit, children }: TripShellProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
            <Pressable accessibilityRole="button" hitSlop={10} onPress={onEdit} style={styles.headerButton}>
              <Text style={styles.headerAction}>Edit</Text>
            </Pressable>
          ),
        }}
      />
      {children}
    </ScrollView>
  );
}

interface MastheadProps {
  kicker: string;
  /** Red for trips taken, green for trips planned. */
  tone: 'report' | 'plan';
  title: string;
  dateline: string;
  stars: number;
}

export function Masthead({ kicker, tone, title, dateline, stars }: MastheadProps) {
  return (
    <View style={styles.masthead}>
      <Text style={[styles.kicker, { color: tone === 'report' ? Colors.been : Colors.green }]}>{kicker}</Text>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {dateline ? <Text style={styles.dateline}>{dateline}</Text> : null}
      <Stars value={stars} size={18} />
    </View>
  );
}

export function Heading({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" style={styles.heading}>
      {children}
    </Text>
  );
}

export function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

interface ProseProps {
  text: string;
  /** Opens the first paragraph with a few words in capitals, as printed reports do. */
  leadIn?: boolean;
}

/** Body text in the book serif, one Text per paragraph. */
export function Prose({ text, leadIn }: ProseProps) {
  return splitParagraphs(text).map((paragraph, index) => {
    if (!leadIn || index > 0) {
      return (
        <Text key={index} style={styles.body}>
          {paragraph}
        </Text>
      );
    }
    const words = paragraph.split(' ');
    const rest = words.slice(3).join(' ');
    return (
      <Text key={index} style={styles.body}>
        <Text style={styles.leadIn}>{words.slice(0, 3).join(' ')}</Text>
        {rest ? ` ${rest}` : ''}
      </Text>
    );
  });
}

/** Slight rotations cycled through the photos, so the prints look laid down by hand. */
const TILTS = [-1.3, 1.1, -0.7, 1.5];

interface PrintStackProps {
  photos: TripPhoto[];
  /** Figure number of the first photo in the stack. */
  firstFigure: number;
}

export function PrintStack({ photos, firstFigure }: PrintStackProps) {
  if (photos.length === 0) return null;
  return (
    <View style={styles.prints}>
      {photos.map((photo, index) => (
        <Print
          key={photo.id}
          photo={photo}
          figure={firstFigure + index}
          tilt={TILTS[index % TILTS.length]}
          taped={index % 2 === 0}
        />
      ))}
    </View>
  );
}

/** A typewritten side note with a yellow rule down its edge. */
export function Aside({ label, text }: { label: string; text: string }) {
  return (
    <View style={styles.aside}>
      <Text style={styles.asideLabel}>{label}</Text>
      <Text style={styles.asideText}>{text}</Text>
    </View>
  );
}

export function EndMark({ children }: { children: string }) {
  return <Text style={styles.end}>— {children} —</Text>;
}

/** Type styles for content laid out on a trip page. */
export const tripType = StyleSheet.create({
  tag: {
    fontFamily: Fonts.mono,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  itemTitle: { color: Colors.text, fontFamily: Fonts.display, fontSize: 25, lineHeight: 29 },
  itemText: { color: Colors.text, fontFamily: Fonts.serif, fontSize: 17, lineHeight: 28 },
  meta: { color: Colors.textSecondary, fontFamily: Fonts.mono, fontSize: 13 },
});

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
    textAlign: 'center',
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
  end: {
    color: Colors.textTertiary,
    fontFamily: Fonts.mono,
    fontSize: 12,
    letterSpacing: 1.5,
    textAlign: 'center',
    marginTop: Spacing.five,
  },
});

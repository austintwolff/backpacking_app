import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { tap } from '@/lib/haptics';

import { Icon, type IconName } from './icon';

export function SectionLabel({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <View style={styles.sectionLabel}>
      <Text style={styles.sectionLabelText}>{children}</Text>
      {hint ? <Text style={styles.sectionHint}>{hint}</Text> : null}
    </View>
  );
}

interface InputProps extends TextInputProps {
  /** Read by screen readers; the visible label is a separate SectionLabel. */
  label: string;
  invalid?: boolean;
  /** A tall multi-line box for long writing. */
  size?: 'line' | 'notes' | 'story';
}

export function Input({ label, invalid, size = 'line', style, ...props }: InputProps) {
  const multiline = size !== 'line';
  return (
    <TextInput
      accessibilityLabel={label}
      placeholderTextColor={Colors.textTertiary}
      multiline={multiline}
      textAlignVertical={multiline ? 'top' : undefined}
      {...props}
      style={[
        styles.input,
        size === 'notes' && styles.inputNotes,
        size === 'story' && styles.inputStory,
        invalid && styles.inputInvalid,
        style,
      ]}
    />
  );
}

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: IconName;
  /** Colour used when selected. */
  tint?: string;
}

export function Chip({ label, selected, onPress, icon, tint = Colors.primary }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.chip,
        selected && { backgroundColor: tint, borderColor: tint },
        pressed && styles.pressed,
      ]}>
      {icon ? <Icon name={icon} size={16} color={selected ? Colors.onPrimary : Colors.textSecondary} /> : null}
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

/** A horizontally scrolling row of chips that bleeds to the screen edges. */
export function ChipRow({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.chipRow, style]}
      contentContainerStyle={styles.chipRowContent}>
      {children}
    </ScrollView>
  );
}

export function ChipWrap({ children }: { children: ReactNode }) {
  return <View style={styles.chipWrap}>{children}</View>;
}

interface SegmentedProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Colour of the selected segment, per option. */
  tint?: (value: T) => string;
  style?: StyleProp<ViewStyle>;
}

export function Segmented<T extends string>({ options, value, onChange, tint, style }: SegmentedProps<T>) {
  return (
    <View style={[styles.segmented, style]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => {
              if (!selected) tap();
              onChange(option.value);
            }}
            style={[
              styles.segment,
              selected && (tint ? { backgroundColor: tint(option.value) } : styles.segmentSelected),
            ]}>
            <Text
              numberOfLines={1}
              style={[
                styles.segmentText,
                selected && { color: tint ? Colors.onPrimary : Colors.text },
              ]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

interface StarsProps {
  value: number;
  size?: number;
  color?: string;
  /** Makes the stars tappable. */
  onChange?: (value: number) => void;
}

export function Stars({ value, size = 14, color = Colors.star, onChange }: StarsProps) {
  // A text glyph, because it is solid on every platform (the web icon font only has an outline star).
  const stars = [1, 2, 3, 4, 5].map((n) => (
    <Text
      key={n}
      style={{ fontSize: size, lineHeight: Math.round(size * 1.2), color: n <= value ? color : Colors.border }}>
      ★
    </Text>
  ));
  if (!onChange) {
    return (
      <View accessibilityLabel={`${value} of 5 stars`} style={styles.stars}>
        {stars}
      </View>
    );
  }
  return (
    <View style={styles.starsInput}>
      {stars.map((star, i) => (
        <Pressable
          key={i}
          accessibilityRole="button"
          accessibilityLabel={`${i + 1} ${i === 0 ? 'star' : 'stars'}`}
          hitSlop={6}
          onPress={() => {
            tap();
            onChange(i + 1);
          }}>
          {star}
        </Pressable>
      ))}
    </View>
  );
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, kind = 'primary', icon, disabled, style }: ButtonProps) {
  const color =
    kind === 'primary' ? Colors.onPrimary : kind === 'danger' ? Colors.danger : Colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        kind === 'primary' ? styles.buttonPrimary : styles.buttonSecondary,
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}>
      {icon ? <Icon name={icon} size={18} color={color} /> : null}
      <Text style={[styles.buttonText, { color }]}>{label}</Text>
    </Pressable>
  );
}

interface EmptyStateProps {
  /** Shown above the title. Ignored when `illustrated` is set. */
  icon: IconName;
  /** Shows the landscape illustration instead of the icon. For a screen's main empty state. */
  illustrated?: boolean;
  title: string;
  body: string;
  action?: { label: string; onPress: () => void };
}

export function EmptyState({ icon, illustrated, title, body, action }: EmptyStateProps) {
  return (
    <View style={styles.empty}>
      {illustrated ? (
        <Image
          source={require('@/assets/images/scene.png')}
          style={styles.emptyArt}
          contentFit="contain"
          accessible={false}
        />
      ) : (
        <Icon name={icon} size={40} color={Colors.textTertiary} />
      )}
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
      {action ? <Button label={action.label} icon="plus" onPress={action.onPress} style={styles.emptyAction} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
  sectionLabel: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    columnGap: Spacing.two,
    rowGap: 2,
    marginTop: Spacing.four,
    marginBottom: Spacing.two,
  },
  sectionLabelText: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  sectionHint: { color: Colors.textTertiary, fontSize: 13 },
  input: {
    minHeight: 50,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    color: Colors.text,
    fontSize: 16,
  },
  inputNotes: { minHeight: 110 },
  inputStory: { minHeight: 260, fontFamily: Fonts.serif, fontSize: 17, lineHeight: 26 },
  inputInvalid: { borderColor: Colors.danger },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  chipText: { color: Colors.textSecondary, fontSize: 14, fontWeight: '500' },
  chipTextSelected: { color: Colors.onPrimary, fontWeight: '600' },
  chipRow: { flexGrow: 0, marginHorizontal: -Spacing.three },
  chipRowContent: { gap: Spacing.two, paddingHorizontal: Spacing.three },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  segmented: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceMuted,
  },
  segmentSelected: { backgroundColor: Colors.surface, boxShadow: '0 1px 3px rgba(22, 38, 29, 0.14)' },
  segment: {
    flex: 1,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md - 3,
    paddingHorizontal: Spacing.two,
  },
  segmentText: { color: Colors.textSecondary, fontSize: 14, fontWeight: '600' },
  stars: { flexDirection: 'row', gap: 1 },
  starsInput: { flexDirection: 'row', gap: Spacing.two + 2 },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    height: 50,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.md,
  },
  buttonPrimary: { backgroundColor: Colors.primary },
  buttonSecondary: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  buttonText: { fontSize: 16, fontWeight: '600' },
  empty: {
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.five,
    gap: Spacing.two,
  },
  emptyArt: { width: 288, height: 162, marginBottom: Spacing.two },
  emptyTitle: { color: Colors.text, fontFamily: Fonts.display, fontSize: 28, marginTop: Spacing.two, textAlign: 'center' },
  emptyBody: { color: Colors.textSecondary, fontSize: 15, lineHeight: 21, textAlign: 'center', maxWidth: 320 },
  emptyAction: { marginTop: Spacing.three, alignSelf: 'center' },
});

import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomTabInset, Colors, Fonts, MaxContentWidth, Spacing } from '@/constants/theme';

/** Top and bottom padding that keeps a tab screen's content clear of the bars. */
export function useTabInsets() {
  const insets = useSafeAreaInsets();
  return {
    top: insets.top + Spacing.three,
    bottom: insets.bottom + BottomTabInset + Spacing.four,
  };
}

interface TabHeaderProps {
  title: string;
  subtitle?: string;
  /** Rendered at the right of the title. */
  action?: ReactNode;
}

export function TabHeader({ title, subtitle, action }: TabHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.titles}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {action}
    </View>
  );
}

export const tabScreenStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.bg },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },
});

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, marginBottom: Spacing.two },
  titles: { flex: 1, gap: 2 },
  title: { color: Colors.text, fontFamily: Fonts.display, fontSize: 44, lineHeight: 48 },
  subtitle: { color: Colors.textSecondary, fontSize: 15 },
});

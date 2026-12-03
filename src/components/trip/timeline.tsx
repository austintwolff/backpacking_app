import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';

/** A vertical line with a marker per entry, like a route drawn down the page. */
export function Timeline({ children }: { children: ReactNode }) {
  return <View style={styles.timeline}>{children}</View>;
}

interface TimelineEntryProps {
  /** Marker colour. A filled marker is a place you stop; a hollow one is a place you pass. */
  color?: string;
  filled?: boolean;
  children: ReactNode;
}

export function TimelineEntry({ color = Colors.green, filled, children }: TimelineEntryProps) {
  return (
    <View style={styles.entry}>
      <View style={[styles.marker, { borderColor: color }, filled && { backgroundColor: color }]} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  timeline: { marginLeft: 5, borderLeftWidth: 1.5, borderLeftColor: Colors.rule },
  entry: { paddingLeft: Spacing.four - 4, paddingBottom: Spacing.four, gap: 4 },
  marker: {
    position: 'absolute',
    left: -6.5,
    top: 4,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: Colors.paper,
    borderWidth: 2.5,
  },
});

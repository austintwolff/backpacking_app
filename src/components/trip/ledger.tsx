import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Spacing } from '@/constants/theme';

export interface Stat {
  value: string;
  label: string;
}

/** The headline numbers of a trip, set large the way a trip report opens. */
export function BigStats({ stats }: { stats: Stat[] }) {
  if (stats.length === 0) return null;
  return (
    <View style={styles.stats}>
      {stats.map((stat, index) => (
        <View key={stat.label} style={[styles.stat, index > 0 && styles.statDivider]}>
          <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
            {stat.value}
          </Text>
          <Text style={styles.statLabel}>{stat.label}</Text>
        </View>
      ))}
    </View>
  );
}

export interface LedgerRow {
  label: string;
  value: string;
}

// Short enough to stay on one line at the leader's fixed width, long enough to fill any screen.
const LEADER = ' .'.repeat(110);

/** Label and value joined by dotted leaders, like the header of a typed trip report. */
export function Ledger({ rows }: { rows: LedgerRow[] }) {
  return (
    <View style={styles.ledger}>
      {rows.map((row) => (
        <View key={row.label} style={styles.row} accessible accessibilityLabel={`${row.label}: ${row.value}`}>
          <Text style={styles.label}>{row.label}</Text>
          {/* The leader is one long line of dots, clipped to whatever space is left. */}
          <View style={styles.leaderClip} importantForAccessibility="no-hide-descendants" aria-hidden>
            <Text style={styles.leader}>{LEADER}</Text>
          </View>
          <Text style={styles.value}>{row.value}</Text>
        </View>
      ))}
    </View>
  );
}

/** Builds ledger rows from label and value pairs, dropping any whose value is empty. */
export function ledgerRows(pairs: [label: string, value: string | null | undefined][]): LedgerRow[] {
  return pairs.flatMap(([label, value]) => (value ? [{ label, value }] : []));
}

/** Two thin lines, the masthead rule of a printed page. */
export function DoubleRule() {
  return (
    <View style={styles.doubleRule}>
      <View style={styles.rule} />
      <View style={styles.rule} />
    </View>
  );
}

/** The centred row of asterisks that old trip reports used between sections. */
export function SectionBreak() {
  return (
    <Text style={styles.sectionBreak} accessible={false}>
      *{'   '}*{'   '}*
    </Text>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', marginTop: Spacing.four },
  stat: { flex: 1, alignItems: 'center', paddingHorizontal: Spacing.two, gap: 2 },
  statDivider: { borderLeftWidth: 1, borderLeftColor: Colors.rule },
  statValue: { color: Colors.primary, fontFamily: Fonts.display, fontSize: 46, lineHeight: 50 },
  statLabel: {
    color: Colors.textSecondary,
    fontFamily: Fonts.mono,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  ledger: { marginTop: Spacing.four, gap: 7 },
  row: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  label: {
    color: Colors.textSecondary,
    fontFamily: Fonts.mono,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  leaderClip: { flex: 1, minWidth: 24, height: 18, overflow: 'hidden' },
  leader: { width: 2000, color: Colors.rule, fontFamily: Fonts.mono, fontSize: 12, lineHeight: 18 },
  value: {
    flexShrink: 1,
    maxWidth: '66%',
    color: Colors.text,
    fontFamily: Fonts.mono,
    fontSize: 14,
    lineHeight: 18,
    textAlign: 'right',
  },
  doubleRule: { gap: 3, marginTop: Spacing.four },
  rule: { height: 1, backgroundColor: Colors.rule },
  sectionBreak: {
    color: Colors.textTertiary,
    fontFamily: Fonts.mono,
    fontSize: 16,
    textAlign: 'center',
    marginVertical: Spacing.five,
  },
});

import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { confirmDestructive } from '@/lib/confirm';
import { tap } from '@/lib/haptics';

import { Icon } from './icon';

export interface OptionalSection {
  id: string;
  label: string;
  /** Says what the section holds, on its row in the add list. */
  hint: string;
  /** Shown beside the label once the section is open. */
  note?: string;
  /** Whether anything has been entered. Filled sections start open and ask before they are removed. */
  filled: boolean;
  /** Empties the section's fields when it is removed. */
  clear: () => void;
  /** Runs when the section is added, to give it a first empty entry for example. */
  onAdd?: () => void;
  content: ReactNode;
}

interface OptionalSectionsProps {
  /** Heading over the list of sections still to add, such as "Add to the plan". */
  addTitle: string;
  sections: OptionalSection[];
}

/**
 * A form made of parts that are all optional. Only the parts in use are shown; the rest
 * wait in a list at the end, each a row with a plus, so a form can stay as short as a
 * name or grow into a full write-up.
 */
export function OptionalSections({ addTitle, sections }: OptionalSectionsProps) {
  const [opened, setOpened] = useState(() => sections.filter((s) => s.filled).map((s) => s.id));
  const open = sections.filter((s) => opened.includes(s.id));
  const waiting = sections.filter((s) => !opened.includes(s.id));

  const add = (section: OptionalSection) => {
    tap();
    section.onAdd?.();
    setOpened((ids) => [...ids, section.id]);
  };

  const remove = (section: OptionalSection) => {
    const close = () => {
      section.clear();
      setOpened((ids) => ids.filter((id) => id !== section.id));
    };
    if (!section.filled) return close();
    confirmDestructive({
      title: `Remove ${section.label}?`,
      message: `Remove “${section.label}”? What you entered in it will be cleared.`,
      action: 'Remove',
      onConfirm: close,
    });
  };

  return (
    <View>
      {open.map((section) => (
        <View key={section.id}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.label}>{section.label}</Text>
              {section.note ? <Text style={styles.note}>{section.note}</Text> : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove section ${section.label}`}
              hitSlop={10}
              onPress={() => remove(section)}
              style={({ pressed }) => pressed && styles.pressed}>
              <Text style={styles.remove}>Remove</Text>
            </Pressable>
          </View>
          {section.content}
        </View>
      ))}

      {waiting.length > 0 ? (
        <>
          <Text style={styles.addTitle}>{addTitle}</Text>
          <View style={styles.addList}>
            {waiting.map((section, index) => (
              <Pressable
                key={section.id}
                accessibilityRole="button"
                accessibilityLabel={`Add section ${section.label}`}
                onPress={() => add(section)}
                style={({ pressed }) => [styles.addRow, index > 0 && styles.addRowDivider, pressed && styles.pressed]}>
                <View style={styles.plus}>
                  <Icon name="plus" size={16} color={Colors.primary} />
                </View>
                <View style={styles.addText}>
                  <Text style={styles.addLabel}>{section.label}</Text>
                  <Text style={styles.addHint}>{section.hint}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

/** A small label over one field inside a section that holds several. */
export function FieldLabel({ children }: { children: string }) {
  return <Text style={styles.fieldLabel}>{children}</Text>;
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.three,
    marginTop: Spacing.four,
    marginBottom: Spacing.two,
  },
  headerText: { flex: 1, flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: Spacing.two, rowGap: 2 },
  label: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  note: { color: Colors.textTertiary, fontSize: 13 },
  remove: { color: Colors.textSecondary, fontSize: 13, fontWeight: '500' },
  pressed: { opacity: 0.6 },
  addTitle: {
    color: Colors.textSecondary,
    fontFamily: Fonts.mono,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
    marginTop: Spacing.four + 4,
    marginBottom: Spacing.two,
  },
  addList: {
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - 2,
    minHeight: 56,
    paddingVertical: Spacing.two + 2,
    paddingHorizontal: Spacing.three - 2,
  },
  addRowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.rule },
  plus: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.greenSoft,
  },
  addText: { flex: 1, gap: 1 },
  addLabel: { color: Colors.text, fontSize: 16, fontWeight: '600' },
  addHint: { color: Colors.textSecondary, fontSize: 13, lineHeight: 18 },
  fieldLabel: { color: Colors.textSecondary, fontSize: 13, fontWeight: '500', marginBottom: 6 },
});

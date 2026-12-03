import { TabList, TabSlot, TabTrigger, Tabs, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Colors, Radius, Shadow, Spacing } from '@/constants/theme';

import { Icon, type IconName } from './icon';

/** On the web the tabs are a floating pill at the bottom, matching where they sit on phones. */
export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={styles.slot} />
      <TabList style={styles.list}>
        <TabTrigger name="index" href="/" asChild>
          <TabButton icon="globe" label="Globe" />
        </TabTrigger>
        <TabTrigger name="wishlist" href="/wishlist" asChild>
          <TabButton icon="star" label="Wishlist" />
        </TabTrigger>
        <TabTrigger name="been" href="/been" asChild>
          <TabButton icon="flag" label="Been" />
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

type TabButtonProps = TabTriggerSlotProps & { icon: IconName; label: string };

function TabButton({ icon, label, isFocused, ref, ...props }: TabButtonProps) {
  const color = isFocused ? Colors.primary : Colors.textSecondary;
  return (
    <Pressable
      {...props}
      ref={ref as ComponentProps<typeof Pressable>['ref']}
      style={[styles.button, isFocused && styles.buttonFocused]}>
      <Icon name={icon} size={20} color={color} />
      <Text style={[styles.label, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  slot: { height: '100%' },
  list: {
    position: 'absolute',
    bottom: Spacing.three,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: Spacing.one,
    padding: Spacing.one,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    boxShadow: Shadow.floating,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    height: 44,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
  },
  buttonFocused: { backgroundColor: Colors.greenSoft },
  label: { fontSize: 14, fontWeight: '600' },
});

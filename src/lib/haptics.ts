import * as Haptics from 'expo-haptics';

/** Light tap for selections. Silently does nothing where haptics are unavailable (web). */
export function tap() {
  if (process.env.EXPO_OS === 'web') return;
  Haptics.selectionAsync().catch(() => {});
}

export function success() {
  if (process.env.EXPO_OS === 'web') return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

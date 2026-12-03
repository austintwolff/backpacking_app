import { Alert } from 'react-native';

interface ConfirmOptions {
  title: string;
  message: string;
  /** Label of the button that goes ahead, such as "Delete". */
  action: string;
  onConfirm: () => void;
}

/** Asks before doing something that throws work away. */
export function confirmDestructive({ title, message, action, onConfirm }: ConfirmOptions) {
  if (process.env.EXPO_OS === 'web') {
    if (window.confirm(message)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: action, style: 'destructive', onPress: onConfirm },
  ]);
}

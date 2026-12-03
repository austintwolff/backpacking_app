import {
  InstrumentSerif_400Regular,
  InstrumentSerif_400Regular_Italic,
} from '@expo-google-fonts/instrument-serif';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Colors } from '@/constants/theme';
import { closeScreen } from '@/lib/navigation';

SplashScreen.preventAutoHideAsync();

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.primary,
    background: Colors.bg,
    card: Colors.bg,
    text: Colors.text,
    border: Colors.border,
  },
};

function CloseButton() {
  const router = useRouter();
  return (
    <Pressable accessibilityRole="button" hitSlop={12} onPress={() => closeScreen(router)}>
      <Text style={styles.close}>Close</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  close: {
    color: Colors.primary,
    fontSize: 17,
    fontWeight: '500',
    // Native headers already inset their buttons; the web header does not.
    paddingHorizontal: process.env.EXPO_OS === 'web' ? 16 : 4,
  },
});

const modal = { presentation: 'modal', headerLeft: () => <CloseButton /> } as const;

export default function RootLayout() {
  // A failed font load falls back to the system face rather than blocking the app.
  const [fontsLoaded, fontError] = useFonts({
    InstrumentSerif_400Regular,
    InstrumentSerif_400Regular_Italic,
  });
  const ready = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <ThemeProvider value={theme}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: Colors.bg },
          headerTintColor: Colors.text,
          headerShadowVisible: false,
          headerTitleAlign: 'center',
          contentStyle: { backgroundColor: Colors.bg },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="place/new" options={{ ...modal, title: 'Add a place' }} />
        <Stack.Screen name="place/[id]/index" options={{ title: '' }} />
        <Stack.Screen name="place/[id]/edit" options={{ ...modal, title: 'Edit' }} />
        <Stack.Screen name="compare" options={{ ...modal, title: 'Rank your wishlist' }} />
      </Stack>
    </ThemeProvider>
  );
}

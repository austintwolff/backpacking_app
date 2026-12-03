import type { useRouter } from 'expo-router';

/** Closes a modal screen. Falls back to the globe when the screen was opened directly by URL. */
export function closeScreen(router: ReturnType<typeof useRouter>) {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/');
  }
}

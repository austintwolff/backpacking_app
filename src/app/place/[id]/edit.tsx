import { Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { PlaceForm } from '@/components/place-form';
import { EmptyState } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { usePlaces } from '@/lib/store';

export default function EditPlaceScreen() {
  const { id, went } = useLocalSearchParams<{ id: string; went?: string }>();
  const place = usePlaces((s) => s.places.find((p) => p.id === id));

  if (!place) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.bg }}>
        <EmptyState icon="pin" title="Place not found" body="It may have been deleted." />
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: place.status === 'visited' ? 'Edit trip' : 'Edit place' }} />
      {/* Keyed so the form's fields reset if the route switches to another place. */}
      <PlaceForm key={place.id} place={place} markVisited={went === '1' && place.status === 'wishlist'} />
    </>
  );
}

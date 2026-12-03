import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';

import { TripPlan } from '@/components/trip/plan';
import { TripReport } from '@/components/trip/report';
import { Button, EmptyState } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { usePlaces } from '@/lib/store';

/** A place's page: the trip report once you have been, the trip plan until then. */
export default function TripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const places = usePlaces((s) => s.places);
  const focusOn = usePlaces((s) => s.focusOn);
  const place = places.find((p) => p.id === id);

  if (!place) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.paper }}>
        <Stack.Screen options={{ title: '' }} />
        <EmptyState icon="pin" title="Place not found" body="It may have been deleted." />
      </View>
    );
  }

  const showOnGlobe = (
    <Button
      kind="secondary"
      icon="globe"
      label="Show on globe"
      onPress={() => {
        focusOn(place.id);
        router.dismissTo('/');
      }}
    />
  );

  if (place.status === 'visited') {
    return <TripReport place={place} places={places} actions={showOnGlobe} />;
  }

  return (
    <TripPlan
      place={place}
      actions={
        <>
          <Button
            icon="flag"
            label="I went. Write the trip report"
            onPress={() => router.push({ pathname: '/place/[id]/edit', params: { id: place.id, went: '1' } })}
          />
          {showOnGlobe}
        </>
      }
    />
  );
}

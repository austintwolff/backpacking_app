import { useLocalSearchParams } from 'expo-router';

import { PlaceForm } from '@/components/place-form';

export default function NewPlaceScreen() {
  const params = useLocalSearchParams<{ lat?: string; lng?: string; status?: string }>();
  const lat = Number(params.lat);
  const lng = Number(params.lng);
  const hasPoint =
    params.lat !== undefined && params.lng !== undefined && Number.isFinite(lat) && Number.isFinite(lng);

  return (
    <PlaceForm
      initialStatus={params.status === 'visited' ? 'visited' : 'wishlist'}
      pickedPoint={hasPoint ? { lat, lng } : undefined}
    />
  );
}

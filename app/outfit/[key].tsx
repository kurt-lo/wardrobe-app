import { useLocalSearchParams, useRouter } from 'expo-router';

import { Backdrop } from '@/components/backdrop';
import { OutfitDetails } from '@/components/outfit-details';
import { ScreenHeader } from '@/components/screen-header';

export default function OutfitScreen() {
  const router = useRouter();
  const { key } = useLocalSearchParams<{ key: string }>();
  return (
    <>
      <Backdrop />
      <ScreenHeader title="Outfit" onBack={() => router.back()} />
      <OutfitDetails outfitKey={key} onDone={() => router.back()} />
    </>
  );
}

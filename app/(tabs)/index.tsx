import { useIsFocused, useRouter } from 'expo-router';

import { ReadyOutfits } from '@/components/ready-outfits';
import { ScreenHeader } from '@/components/screen-header';

export default function TodayScreen() {
  const router = useRouter();
  return (
    <>
      <ScreenHeader title="Today" />
      <ReadyOutfits
        active={useIsFocused()}
        onOpen={(key) => router.push({ pathname: '/outfit/[key]', params: { key } })}
      />
    </>
  );
}

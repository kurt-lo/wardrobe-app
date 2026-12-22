import { useLocalSearchParams, useRouter } from 'expo-router';

import { Backdrop } from '@/components/backdrop';
import { ItemEditor } from '@/components/item-editor';
import { ScreenHeader } from '@/components/screen-header';

export default function EditItemScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <>
      <Backdrop />
      <ScreenHeader title="Edit item" onBack={() => router.back()} />
      <ItemEditor itemId={id} onDone={() => router.back()} />
    </>
  );
}

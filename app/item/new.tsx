import { useRouter } from 'expo-router';

import { Backdrop } from '@/components/backdrop';
import { ItemEditor } from '@/components/item-editor';
import { ScreenHeader } from '@/components/screen-header';

export default function NewItemScreen() {
  const router = useRouter();
  return (
    <>
      <Backdrop />
      <ScreenHeader title="Add item" onBack={() => router.back()} />
      <ItemEditor onDone={() => router.back()} />
    </>
  );
}

import { useLocalSearchParams, useRouter } from 'expo-router';

import { ItemEditor } from '@/components/item-editor';

export default function EditItemScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ItemEditor itemId={id} onDone={() => router.back()} />;
}

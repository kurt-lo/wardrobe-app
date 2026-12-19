import { useRouter } from 'expo-router';

import { ItemEditor } from '@/components/item-editor';

export default function NewItemScreen() {
  const router = useRouter();
  return <ItemEditor onDone={() => router.back()} />;
}

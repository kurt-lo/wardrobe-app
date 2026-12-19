import { useRouter } from 'expo-router';

import { ClosetList } from '@/components/closet-list';

export default function ClosetScreen() {
  const router = useRouter();
  return (
    <ClosetList
      onAdd={() => router.push('/item/new')}
      onOpen={(id) => router.push({ pathname: '/item/[id]', params: { id } })}
    />
  );
}

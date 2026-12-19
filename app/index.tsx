import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { ClosetList } from '@/components/closet-list';
import { HomeNavigation } from '@/components/home-navigation';

export default function ClosetScreen() {
  const router = useRouter();
  return (
    <View style={{ flex: 1 }}>
      <HomeNavigation
        onSuggest={() => router.push('/outfit')}
        onFavorites={() => router.push('/favorites')}
        onHistory={() => router.push('/history')}
      />
      <ClosetList
        onAdd={() => router.push('/item/new')}
        onOpen={(id) => router.push({ pathname: '/item/[id]', params: { id } })}
      />
    </View>
  );
}

import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { ClosetList } from '@/components/closet-list';
import { ExportReminder } from '@/components/export-reminder';

export default function ClosetScreen() {
  const router = useRouter();
  return (
    <View style={{ flex: 1 }}>
      <ClosetList
        banner={<ExportReminder onExport={() => router.push('/settings')} />}
        onAdd={() => router.push('/item/new')}
        onOpen={(id) => router.push({ pathname: '/item/[id]', params: { id } })}
      />
    </View>
  );
}

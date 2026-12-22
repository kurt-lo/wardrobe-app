import { useRouter } from 'expo-router';

import { ClosetList } from '@/components/closet-list';
import { ExportReminder } from '@/components/export-reminder';
import { ScreenHeader } from '@/components/screen-header';

export default function ClosetScreen() {
  const router = useRouter();
  return (
    <>
      <ScreenHeader title="Closet" />
      <ClosetList
        banner={<ExportReminder onExport={() => router.push('/settings')} />}
        onOpen={(id) => router.push({ pathname: '/item/[id]', params: { id } })}
      />
    </>
  );
}

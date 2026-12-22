import { OutfitsView } from '@/components/outfits-view';
import { ScreenHeader } from '@/components/screen-header';

export default function OutfitsScreen() {
  return (
    <>
      <ScreenHeader title="Outfits" />
      <OutfitsView />
    </>
  );
}

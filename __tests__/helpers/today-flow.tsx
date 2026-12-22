import { fireEvent, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { OutfitDetails } from '@/components/outfit-details';
import { ReadyOutfits } from '@/components/ready-outfits';

/** Today and the outfit screen without the router: opening an outfit replaces the grid. */
export function TodayFlow() {
  const [open, setOpen] = useState<string | null>(null);
  return open === null ? (
    <ReadyOutfits active onOpen={setOpen} />
  ) : (
    <OutfitDetails outfitKey={open} onDone={() => setOpen(null)} />
  );
}

export const outfitCards = () => screen.queryAllByRole('button', { name: /^Outfit: / });
export const cardNames = (): string[] =>
  outfitCards().map((card) => card.props.accessibilityLabel.replace('Outfit: ', ''));

/** Waits for the ready outfits and opens the one at `index`. */
export async function openOutfit(index = 0): Promise<void> {
  const cards = await screen.findAllByRole('button', { name: /^Outfit: / });
  await fireEvent.press(cards[index]);
}

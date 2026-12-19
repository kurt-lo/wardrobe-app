import {
  CATEGORIES,
  FORMALITIES,
  ITEM_STATUSES,
  RATING_VALUES,
  SEASONS,
  WEATHER_TAGS,
} from '@/domain/closet-types';

describe('closet vocabulary', () => {
  it('Item attributes: category is one of the six allowed values', () => {
    expect([...CATEGORIES]).toEqual(['top', 'bottom', 'dress', 'outerwear', 'shoes', 'accessory']);
  });

  it('Item attributes: status is active, in laundry, damaged or retired', () => {
    expect([...ITEM_STATUSES]).toEqual(['active', 'in_laundry', 'damaged', 'retired']);
  });

  it('Formality matching: formality is ordered workout, casual, smart casual, formal', () => {
    expect([...FORMALITIES]).toEqual(['workout', 'casual', 'smart_casual', 'formal']);
  });

  it('Weather tags: the fixed set is waterproof, suede and warm', () => {
    expect([...WEATHER_TAGS]).toEqual(['waterproof', 'suede', 'warm']);
  });

  it('Ratings with context: a rating is liked, disliked or worn', () => {
    expect([...RATING_VALUES]).toEqual(['liked', 'disliked', 'worn']);
  });

  it('has the four seasons', () => {
    expect([...SEASONS]).toEqual(['spring', 'summer', 'autumn', 'winter']);
  });
});

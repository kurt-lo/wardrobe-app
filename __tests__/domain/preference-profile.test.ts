import type { Item, Rating, RatingValue } from '@/domain/closet-types';
import {
  buildProfile,
  HALF_LIFE_DAYS,
  NEUTRAL_PROFILE,
  outfitAttributeKeys,
  profileSummaryText,
  RATING_SIGNAL,
  scoreOutfit,
  SUMMARY_MIN_SCORE,
  summarizeProfile,
} from '@/domain/preference-profile';

import { idsOf, makeItem, suggestOk } from '../helpers/engine-fixtures';

const TODAY = new Date(2026, 5, 15, 12, 0, 0); // 2026-06-15

let ratingCounter = 0;
function rating(value: RatingValue, items: Item[], ratedOn = '2026-06-15'): Rating {
  ratingCounter += 1;
  return {
    id: `rating-${ratingCounter}`,
    userId: 'local-user',
    outfitId: null,
    value,
    itemIds: items.map((item) => item.id),
    context: { temperatureC: null, rainProbability: null, occasion: null },
    ratedOn,
    createdAt: 'c',
  };
}

const byId = (items: Item[]) => new Map(items.map((item) => [item.id, item]));

const orangeTop = makeItem({
  id: 'top-a-orange',
  category: 'top',
  color: 'orange',
  tags: ['Loud'],
});
const blueTop = makeItem({ id: 'top-b-blue', category: 'top', color: 'blue' });
const jeans = makeItem({
  id: 'bottom-1',
  category: 'bottom',
  color: 'black',
  formality: 'smart_casual',
});
const shoes = makeItem({ id: 'shoes-1', category: 'shoes', color: 'brown' });

describe('Preference profile', () => {
  it('No ratings yet: the profile is neutral and has no effect on scoring', () => {
    const profile = buildProfile([], byId([orangeTop]), TODAY);

    expect(profile).toEqual(NEUTRAL_PROFILE);
    expect(scoreOutfit(profile, [orangeTop, jeans, shoes])).toBe(0);

    const closet = [orangeTop, blueTop, jeans, shoes];
    const without = suggestOk(closet);
    const withNeutral = suggestOk(closet, { profile });
    expect(withNeutral.outfits.map((o) => [o.key, o.score])).toEqual(
      without.outfits.map((o) => [o.key, o.score]),
    );
  });

  it('Repeated dislikes: after rejecting outfits with an orange top several times, outfits with it rank lower', () => {
    const closet = [orangeTop, blueTop, jeans, shoes];
    // Without ratings the orange top wins the tie on id.
    expect(idsOf(suggestOk(closet).outfits[0].items)).toContain('top-a-orange');

    const dislikes = [1, 2, 3].map(() => rating('disliked', [orangeTop, jeans, shoes]));
    const profile = buildProfile(dislikes, byId(closet), TODAY);

    const { outfits } = suggestOk(closet, { profile });
    expect(idsOf(outfits[0].items)).toContain('top-b-blue');
    expect(idsOf(outfits[1].items)).toContain('top-a-orange');
  });

  it('liked and worn ratings raise a preference and disliked lowers it', () => {
    const closet = [orangeTop, jeans, shoes];
    const liked = buildProfile([rating('liked', [orangeTop])], byId(closet), TODAY);
    const worn = buildProfile([rating('worn', [orangeTop])], byId(closet), TODAY);
    const disliked = buildProfile([rating('disliked', [orangeTop])], byId(closet), TODAY);

    expect(liked['item:top-a-orange']).toBe(RATING_SIGNAL.liked);
    expect(worn['item:top-a-orange']).toBe(RATING_SIGNAL.worn);
    expect(disliked['item:top-a-orange']).toBe(RATING_SIGNAL.disliked);
    expect(RATING_SIGNAL.liked).toBeGreaterThan(0);
    expect(RATING_SIGNAL.disliked).toBeLessThan(0);
    expect(scoreOutfit(liked, [orangeTop])).toBeGreaterThan(0);
    expect(scoreOutfit(disliked, [orangeTop])).toBeLessThan(0);
  });

  it('older ratings count for less: the weight halves every 60 days', () => {
    const closet = [orangeTop];
    const weightAfter = (ratedOn: string) =>
      buildProfile([rating('liked', closet, ratedOn)], byId(closet), TODAY)['item:top-a-orange'];

    expect(HALF_LIFE_DAYS).toBe(60);
    expect(weightAfter('2026-06-15')).toBe(1);
    expect(weightAfter('2026-04-16')).toBeCloseTo(0.5, 10); // 60 days earlier
    expect(weightAfter('2026-02-15')).toBeCloseTo(0.25, 10); // 120 days earlier
    expect(weightAfter('2026-06-16')).toBe(1); // a date in the future counts as today
  });

  it('a recent dislike outweighs a much older like of the same item', () => {
    const closet = [orangeTop];
    const profile = buildProfile(
      [rating('liked', closet, '2025-06-15'), rating('disliked', closet, '2026-06-14')],
      byId(closet),
      TODAY,
    );
    expect(profile['item:top-a-orange']).toBeLessThan(0);
  });

  it('scores items, colors, categories, tags, formality levels and color pairings', () => {
    const keys = outfitAttributeKeys([orangeTop, jeans, shoes]);

    expect(keys).toEqual(
      expect.arrayContaining([
        'item:top-a-orange',
        'color:orange',
        'category:top',
        'tag:loud',
        'formality:1', // no formality counts as casual
        'formality:2',
        'pair:black+orange',
        'pair:black+brown',
        'pair:brown+orange',
      ]),
    );
  });

  it('counts a repeated attribute once per outfit', () => {
    const keys = outfitAttributeKeys([
      makeItem({ id: 'a', color: 'Red' }),
      makeItem({ id: 'b', color: 'red', category: 'bottom' }),
    ]);
    expect(keys.filter((key) => key === 'color:red')).toHaveLength(1);
    expect(keys.some((key) => key.startsWith('pair:'))).toBe(false);
  });

  it('learns a color pairing, not just single items', () => {
    const redTop = makeItem({ id: 'red-top', category: 'top', color: 'red' });
    const greenBottom = makeItem({ id: 'green-bottom', category: 'bottom', color: 'green' });
    const profile = buildProfile(
      [rating('liked', [redTop, greenBottom])],
      byId([redTop, greenBottom]),
      TODAY,
    );

    expect(profile['pair:green+red']).toBe(1);
  });

  it('skips ratings whose items no longer exist', () => {
    const profile = buildProfile([rating('liked', [orangeTop])], new Map(), TODAY);
    expect(profile).toEqual({});
  });

  it('is the same whatever order the ratings are given in', () => {
    const closet = [orangeTop, blueTop, jeans];
    const ratings = [
      rating('liked', [orangeTop], '2026-06-01'),
      rating('disliked', [blueTop], '2026-06-10'),
      rating('worn', [orangeTop, jeans], '2026-06-12'),
    ];
    const forward = buildProfile(ratings, byId(closet), TODAY);
    const backward = buildProfile([...ratings].reverse(), byId(closet), TODAY);
    for (const key of Object.keys(forward)) expect(backward[key]).toBeCloseTo(forward[key], 10);
  });
});

describe('Profile summary for the AI', () => {
  const sweater = makeItem({
    id: 'secret-id-123',
    name: 'Grandma sweater',
    brand: 'SecretBrand',
    notes: 'private note about the wedding',
    photoPath: 'file:///photos/grandma.jpg',
    thumbnailPath: 'file:///photos/grandma-thumb.jpg',
    category: 'top',
    color: 'red',
    tags: ['cozy'],
    formality: 'casual',
  });
  const slacks = makeItem({
    id: 'secret-id-456',
    name: 'Office slacks',
    brand: 'AnotherBrand',
    notes: 'hemmed last spring',
    category: 'bottom',
    color: 'gray',
    tags: ['work'],
    formality: 'formal',
  });
  const closet = [sweater, slacks];
  const profile = buildProfile(
    [rating('liked', [sweater]), rating('liked', [sweater]), rating('disliked', [slacks])],
    byId(closet),
    TODAY,
  );

  it('Summary content: lists the top liked and disliked attributes', () => {
    const summary = summarizeProfile(profile);

    expect(summary.liked).toEqual({
      colors: ['red'],
      categories: ['top'],
      tags: ['cozy'],
      formality: ['casual'],
    });
    expect(summary.disliked).toEqual({
      colors: ['gray'],
      categories: ['bottom'],
      tags: ['work'],
      formality: ['formal'],
    });
  });

  it('Summary content: contains no item names, notes, brands, photos or item ids', () => {
    const summary = summarizeProfile(profile);
    const everything = JSON.stringify(summary) + profileSummaryText(summary);

    for (const secret of [
      'Grandma sweater',
      'Office slacks',
      'SecretBrand',
      'AnotherBrand',
      'private note',
      'hemmed last spring',
      'grandma.jpg',
      'photos',
      'secret-id',
      'top-a-orange',
    ]) {
      expect(everything).not.toContain(secret);
    }
  });

  it('writes a short readable summary', () => {
    expect(profileSummaryText(summarizeProfile(profile))).toBe(
      'Likes colors: red; categories: top; tags: cozy; formality: casual. ' +
        'Dislikes colors: gray; categories: bottom; tags: work; formality: formal.',
    );
  });

  it('Summary content: with no ratings the summary says there are no preferences yet', () => {
    const summary = summarizeProfile(NEUTRAL_PROFILE);
    expect(summary.liked.colors).toEqual([]);
    expect(profileSummaryText(summary)).toBe('No preferences yet.');
  });

  it('lists only the strongest few, strongest first', () => {
    const colors = ['red', 'blue', 'green', 'pink', 'orange'].map((color, index) =>
      makeItem({ id: `c-${index}`, color }),
    );
    const ratings = colors.flatMap((item, index) =>
      Array.from({ length: colors.length - index }, () => rating('liked', [item])),
    );

    const summary = summarizeProfile(buildProfile(ratings, byId(colors), TODAY));

    expect(summary.liked.colors).toEqual(['red', 'blue', 'green']);
    expect(
      summarizeProfile(buildProfile(ratings, byId(colors), TODAY), 5).liked.colors,
    ).toHaveLength(5);
  });

  it('leaves out attributes too weak to mean anything', () => {
    const profileOfOld = buildProfile(
      [rating('liked', [sweater], '2024-01-01')],
      byId(closet),
      TODAY,
    );
    expect(profileOfOld['color:red']).toBeLessThan(SUMMARY_MIN_SCORE);
    expect(summarizeProfile(profileOfOld).liked.colors).toEqual([]);
  });
});

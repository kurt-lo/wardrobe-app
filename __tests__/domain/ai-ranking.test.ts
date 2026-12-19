import type { Item } from '@/domain/closet-types';
import {
  applyRanking,
  buildRankingRequest,
  MAX_AI_CANDIDATES,
  MAX_REASON_LENGTH,
} from '@/domain/ai-ranking';
import type { SuggestedOutfit } from '@/domain/outfit-engine';

function item(id: string, over: Partial<Item> = {}): Item {
  return {
    id,
    userId: 'local-user',
    name: `Secret name ${id}`,
    category: 'top',
    color: 'blue',
    seasons: ['summer'],
    tags: ['linen'],
    weatherTags: ['warm'],
    brand: `Secret brand ${id}`,
    size: 'M',
    formality: 'casual',
    status: 'active',
    notes: `Secret note ${id}`,
    photoPath: `file:///photos/${id}.jpg`,
    thumbnailPath: `file:///photos/${id}-t.jpg`,
    lastWornOn: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...over,
  };
}

function outfit(...ids: string[]): SuggestedOutfit {
  return {
    items: ids.map((id) => item(id)),
    includesRecentlyWorn: false,
    key: [...ids].sort().join('|'),
    score: 1,
    breakdown: { formality: 0, weather: 0, color: 0, recentWear: 0, preference: 0 },
  };
}

const OUTFITS = [outfit('a1', 'a2'), outfit('b1', 'b2'), outfit('c1', 'c2')];
const CONTEXT = { weather: { temperatureC: 12, rainProbability: 60 }, occasion: 'work' as const };

describe('AI outfit ranking: the request', () => {
  it('Metadata only: a ranking request holds no photos, names, brands, notes or identifiers', () => {
    const { request } = buildRankingRequest(OUTFITS, CONTEXT, 'Likes colors: blue.');
    const text = JSON.stringify(request);

    for (const secret of ['Secret name', 'Secret brand', 'Secret note', 'file://', 'local-user']) {
      expect(text).not.toContain(secret);
    }
    for (const id of ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']) expect(text).not.toContain(id);
    expect(text).not.toMatch(/photo|thumbnail|userId|"name"|"brand"|"notes"|"size"/i);
  });

  it('describes each item by category, color, season, tags, weather tags and formality only', () => {
    const { request } = buildRankingRequest([outfit('a1')], CONTEXT, '');

    expect(request.candidates[0].items[0]).toEqual({
      ref: '1.1',
      category: 'top',
      color: 'blue',
      seasons: ['summer'],
      tags: ['linen'],
      weatherTags: ['warm'],
      formality: 'casual',
    });
  });

  it('carries the weather, the occasion and the profile summary', () => {
    const { request } = buildRankingRequest(OUTFITS, CONTEXT, 'Likes colors: blue.');
    expect(request.context).toEqual({
      weather: { temperatureC: 12, rainProbability: 60 },
      occasion: 'work',
    });
    expect(request.profileSummary).toBe('Likes colors: blue.');
  });

  it('labels outfits and items with opaque per-request references', () => {
    const { request } = buildRankingRequest(OUTFITS, CONTEXT, '');
    expect(request.candidates.map((candidate) => candidate.outfit)).toEqual(['1', '2', '3']);
    expect(request.candidates[1].items.map((entry) => entry.ref)).toEqual(['2.1', '2.2']);
  });

  it('sends only the best few candidates', () => {
    const many = Array.from({ length: MAX_AI_CANDIDATES + 4 }, (_, index) => outfit(`x${index}`));
    const { request, sent } = buildRankingRequest(many, CONTEXT, '');
    expect(request.candidates).toHaveLength(MAX_AI_CANDIDATES);
    expect(sent).toEqual(many.slice(0, MAX_AI_CANDIDATES));
  });

  it('does not mutate the closet items it describes', () => {
    const before = JSON.stringify(OUTFITS);
    buildRankingRequest(OUTFITS, CONTEXT, '');
    expect(JSON.stringify(OUTFITS)).toBe(before);
  });
});

describe('AI outfit ranking: the answer', () => {
  const sent = OUTFITS;

  it('reorders the candidates and keeps the explanation', () => {
    const result = applyRanking(sent, {
      ranking: [
        { outfit: '3', reason: 'Best for rain.' },
        { outfit: '1', items: ['1.1', '1.2'], reason: 'Smart enough.' },
      ],
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.outfits.map((entry) => entry.key)).toEqual(['c1|c2', 'a1|a2', 'b1|b2']);
    expect(result.reasons).toEqual({ 'c1|c2': 'Best for rain.', 'a1|a2': 'Smart enough.' });
  });

  it('Invalid AI answer: an outfit that was not a candidate discards the whole result', () => {
    expect(applyRanking(sent, { ranking: [{ outfit: '9', reason: 'x' }] })).toEqual({ ok: false });
    expect(
      applyRanking(sent, {
        ranking: [
          { outfit: '1', reason: 'ok' },
          { outfit: 'made-up', reason: 'x' },
        ],
      }),
    ).toEqual({ ok: false });
  });

  it('Invalid AI answer: an item that was not a candidate discards the whole result', () => {
    expect(
      applyRanking(sent, { ranking: [{ outfit: '1', items: ['1.1', '3.2'], reason: 'x' }] }),
    ).toEqual({ ok: false });
    expect(
      applyRanking(sent, { ranking: [{ outfit: '1', items: ['shoe-from-nowhere'], reason: 'x' }] }),
    ).toEqual({ ok: false });
  });

  it.each([
    ['not an object', 'rank them'],
    ['null', null],
    ['no ranking', {}],
    ['a ranking that is not a list', { ranking: 'first' }],
    ['an empty ranking', { ranking: [] }],
    ['an entry that is not an object', { ranking: ['1'] }],
    ['an outfit that is not text', { ranking: [{ outfit: 1, reason: 'x' }] }],
    [
      'the same outfit twice',
      {
        ranking: [
          { outfit: '1', reason: 'a' },
          { outfit: '1', reason: 'b' },
        ],
      },
    ],
    ['items that are not a list', { ranking: [{ outfit: '1', items: '1.1', reason: 'x' }] }],
  ])('discards %s', (_name, answer) => {
    expect(applyRanking(sent, answer)).toEqual({ ok: false });
  });

  it('keeps the rule order for outfits the AI left out', () => {
    const result = applyRanking(sent, { ranking: [{ outfit: '2', reason: 'Nice.' }] });
    expect(result.ok && result.outfits.map((entry) => entry.key)).toEqual([
      'b1|b2',
      'a1|a2',
      'c1|c2',
    ]);
  });

  it('shortens long explanations and drops missing or non-text ones', () => {
    const long = 'word '.repeat(200);
    const result = applyRanking(sent, {
      ranking: [{ outfit: '1', reason: long }, { outfit: '2' }, { outfit: '3', reason: 42 }],
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.reasons['a1|a2'].length).toBeLessThanOrEqual(MAX_REASON_LENGTH);
    expect(result.reasons['b1|b2']).toBeUndefined();
    expect(result.reasons['c1|c2']).toBeUndefined();
  });
});

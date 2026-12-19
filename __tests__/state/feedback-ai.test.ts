import { saveDailyCap } from '@/data/ai-settings';
import { currentOutfit } from '@/state/feedback-store';
import type { RankingRequest } from '@/domain/ai-ranking';
import { AiProviderError, type AiCallOptions } from '@/services/ai-provider';

import { createMockAiProvider, SECRET_KEY, type MockAiProvider } from '../helpers/fake-ai';
import { MILD } from '../helpers/fake-weather';
import { createTestApp, type TestAppOptions } from '../helpers/test-app';

/** A closet with two tops, so the rule engine has two outfits: Blue tee first, Grey tee second. */
async function appWithTwoOutfits(options: TestAppOptions = {}) {
  const app = await createTestApp(undefined, { aiKey: SECRET_KEY, ...options });
  const make = (name: string, category: 'top' | 'bottom' | 'shoes', color: string) =>
    app.repositories.items.create({ name, category, color });
  await make('Blue tee', 'top', 'blue');
  await make('Grey tee', 'top', 'gray');
  await make('Black jeans', 'bottom', 'black');
  await make('Brown boots', 'shoes', 'brown');
  await app.closet.getState().load();
  return app;
}

const shownName = (app: Awaited<ReturnType<typeof appWithTwoOutfits>>) =>
  currentOutfit(app.feedback.getState())?.items[0].name;

const answering = (outfit: string, reason = 'Better today.') =>
  createMockAiProvider({ ranking: { ranking: [{ outfit, reason }] } });

describe('AI is optional (suggestions)', () => {
  it('No key: outfits come from the rule engine and no AI request is made', async () => {
    const provider = answering('2');
    const app = await appWithTwoOutfits({ aiKey: null, aiProvider: provider });

    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();

    expect(shownName(app)).toBe('Blue tee');
    expect(provider.rankOutfits).not.toHaveBeenCalled();
    expect(app.feedback.getState().aiNotice).toBeNull();
    expect(app.feedback.getState().aiStatus).toBe('idle');
  });

  it('with no valid outfit there is nothing to rank and no request is made', async () => {
    const provider = answering('2');
    const app = await createTestApp(undefined, { aiKey: SECRET_KEY, aiProvider: provider });

    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();

    expect(app.feedback.getState().result?.kind).toBe('no_valid_outfit');
    expect(provider.rankOutfits).not.toHaveBeenCalled();
  });
});

describe('AI outfit ranking (suggestions)', () => {
  it('replaces the order and keeps the explanation once the AI answers', async () => {
    const app = await appWithTwoOutfits({ aiProvider: answering('2', 'Better for rain.') });

    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();

    const state = app.feedback.getState();
    expect(shownName(app)).toBe('Grey tee');
    expect(state.aiReasons[currentOutfit(state)?.key ?? '']).toBe('Better for rain.');
    expect(state.aiStatus).toBe('idle');
    expect(state.aiNotice).toBeNull();
  });

  it('sends the weather, the occasion and the profile summary with the candidates', async () => {
    const provider = answering('1');
    const app = await appWithTwoOutfits({ aiProvider: provider, weather: MILD });
    app.feedback.getState().setOccasion('work');

    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();

    const [request] = provider.rankOutfits.mock.calls[0];
    expect(request.context).toEqual({ weather: MILD, occasion: 'work' });
    expect(request.profileSummary).toBe('No preferences yet.');
    expect(request.candidates).toHaveLength(2);
  });

  it('Metadata only: nothing from the closet but attributes reaches the provider', async () => {
    const provider = answering('1');
    const app = await appWithTwoOutfits({ aiProvider: provider });
    const [tee] = app.closet.getState().items;
    await app.repositories.items.update(tee.id, {
      brand: 'Secret brand',
      notes: 'Secret note',
      photoPath: 'file:///secret.jpg',
    });
    await app.closet.getState().load();

    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();

    const text = JSON.stringify(provider.rankOutfits.mock.calls[0][0]);
    for (const secret of ['Blue tee', 'Grey tee', 'Secret', 'secret.jpg', 'local-user', tee.id]) {
      expect(text).not.toContain(secret);
    }
  });

  it('keeps the AI order when the user rejects the top outfit', async () => {
    const app = await appWithTwoOutfits({ aiProvider: answering('2') });
    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();
    expect(shownName(app)).toBe('Grey tee');

    await app.feedback.getState().reject();

    expect(shownName(app)).toBe('Blue tee');
  });

  it('asks the AI again for a fresh request', async () => {
    const provider = answering('2');
    const app = await appWithTwoOutfits({ aiProvider: provider });

    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();
    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();

    expect(provider.rankOutfits).toHaveBeenCalledTimes(2);
  });
});

describe('Fallback on failure (suggestions)', () => {
  it('Provider error: the rule engine outfits stay and a notice says AI was unavailable', async () => {
    const provider = createMockAiProvider({ error: new AiProviderError('unavailable', 'down') });
    const app = await appWithTwoOutfits({ aiProvider: provider });

    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();

    expect(shownName(app)).toBe('Blue tee');
    expect(app.feedback.getState().aiNotice).toBe(
      'AI was unavailable, so these outfits come from the rule engine.',
    );
  });

  it('Invalid AI answer: shows the rule engine order', async () => {
    const provider = createMockAiProvider({
      ranking: { ranking: [{ outfit: '1', items: ['7.7'], reason: 'x' }] },
    });
    const app = await appWithTwoOutfits({ aiProvider: provider });

    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();

    expect(shownName(app)).toBe('Blue tee');
    expect(app.feedback.getState().aiNotice).toContain('AI was unavailable');
  });

  it('a failure inside the AI service never reaches the user as an error', async () => {
    const app = await appWithTwoOutfits({ aiProvider: answering('2') });
    app.aiKeys.get.mockRejectedValue(new Error('keychain is locked'));

    await app.feedback.getState().suggest();
    await expect(app.feedback.getState().settleAi()).resolves.toBeUndefined();

    expect(shownName(app)).toBe('Blue tee');
    expect(app.feedback.getState().aiNotice).toContain('AI was unavailable');
  });
});

describe('Daily call cap (suggestions)', () => {
  it('Cap reached: no request is sent and the user is told the cap was reached', async () => {
    const provider = answering('2');
    const app = await appWithTwoOutfits({ aiProvider: provider });
    await saveDailyCap(app.repositories.settings, 1);

    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();
    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();

    expect(provider.rankOutfits).toHaveBeenCalledTimes(1);
    expect(shownName(app)).toBe('Blue tee');
    expect(app.feedback.getState().aiNotice).toBe(
      'The daily AI limit was reached, so these outfits come from the rule engine.',
    );
  });

  it('clears an old notice when the next request goes well', async () => {
    const app = await appWithTwoOutfits({ aiProvider: answering('2') });
    await saveDailyCap(app.repositories.settings, 1);
    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();
    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();
    expect(app.feedback.getState().aiNotice).not.toBeNull();

    app.clock.now = new Date(app.clock.now.getTime() + 24 * 3_600_000);
    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();

    expect(app.feedback.getState().aiNotice).toBeNull();
    expect(shownName(app)).toBe('Grey tee');
  });
});

describe('AI suggestion path timing (suggestions)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('shows the rule engine result first and does not wait for the AI', async () => {
    const app = await appWithTwoOutfits({
      aiProvider: createMockAiProvider({
        delayMs: 3000,
        ranking: { ranking: [{ outfit: '2', reason: 'Better.' }] },
      }),
    });

    await app.feedback.getState().suggest();

    expect(shownName(app)).toBe('Blue tee');
    expect(app.feedback.getState().aiStatus).toBe('ranking');

    await jest.advanceTimersByTimeAsync(3000);
    await app.feedback.getState().settleAi();

    expect(shownName(app)).toBe('Grey tee');
    expect(app.feedback.getState().aiStatus).toBe('idle');
  });

  it('AI too slow: the request is abandoned after 5 seconds and the rule order stays', async () => {
    const app = await appWithTwoOutfits({ aiProvider: createMockAiProvider({ delayMs: 30_000 }) });

    await app.feedback.getState().suggest();
    await jest.advanceTimersByTimeAsync(5000);
    await app.feedback.getState().settleAi();

    expect(shownName(app)).toBe('Blue tee');
    expect(app.feedback.getState().aiNotice).toContain('AI was unavailable');
    expect(app.feedback.getState().aiStatus).toBe('idle');
  });

  it('Interaction while waiting: favorites and worn logs are not held up by a pending request', async () => {
    const app = await appWithTwoOutfits({ aiProvider: createMockAiProvider({ delayMs: 30_000 }) });
    await app.feedback.getState().suggest();
    expect(app.feedback.getState().aiStatus).toBe('ranking');

    await app.feedback.getState().saveFavorite();
    await app.feedback.getState().logWorn();

    expect(app.feedback.getState().favorites).toHaveLength(1);
    expect(
      app.feedback
        .getState()
        .ratings.map((rating) => rating.value)
        .sort(),
    ).toEqual(['liked', 'worn']);
    await jest.advanceTimersByTimeAsync(5000);
    await app.feedback.getState().settleAi();
  });

  it('AI answers in time: a 2 second answer re-orders the outfits', async () => {
    const app = await appWithTwoOutfits({
      aiProvider: createMockAiProvider({
        delayMs: 2000,
        ranking: { ranking: [{ outfit: '2', reason: 'Better.' }] },
      }),
    });
    await app.feedback.getState().suggest();
    expect(shownName(app)).toBe('Blue tee');

    await jest.advanceTimersByTimeAsync(2000);
    await app.feedback.getState().settleAi();

    expect(shownName(app)).toBe('Grey tee');
    expect(app.feedback.getState().aiNotice).toBeNull();
  });

  it("AI answers in time: the user's place is kept, so an outfit rejected meanwhile does not come back", async () => {
    const app = await appWithTwoOutfits({
      aiProvider: createMockAiProvider({
        delayMs: 2000,
        ranking: { ranking: [{ outfit: '1', reason: 'Best.' }] },
      }),
    });
    await app.feedback.getState().suggest();
    await app.feedback.getState().reject(); // the user moves on from Blue tee while the AI works
    expect(shownName(app)).toBe('Grey tee');

    await jest.advanceTimersByTimeAsync(2000);
    await app.feedback.getState().settleAi();

    expect(shownName(app)).toBe('Grey tee');
    expect(app.feedback.getState().rejected.size).toBe(1);
  });

  it('Interaction while waiting: rejecting an outfit completes immediately while the AI request is pending', async () => {
    const app = await appWithTwoOutfits({ aiProvider: createMockAiProvider({ delayMs: 30_000 }) });
    await app.feedback.getState().suggest();
    expect(shownName(app)).toBe('Blue tee');
    expect(app.feedback.getState().aiStatus).toBe('ranking');

    await app.feedback.getState().reject(); // resolves without any timer advancing

    expect(shownName(app)).toBe('Grey tee');
    expect(app.feedback.getState().ratings[0].value).toBe('disliked');
    expect(app.feedback.getState().aiStatus).toBe('ranking');
    await jest.advanceTimersByTimeAsync(5000);
    await app.feedback.getState().settleAi();
  });

  it('ignores a late answer to a request the user has already replaced', async () => {
    const calls: number[] = [];
    const provider: MockAiProvider = {
      rankOutfits: jest.fn(async (_request: RankingRequest, _options: AiCallOptions) => {
        calls.push(calls.length);
        const first = calls.length === 1;
        await new Promise((resolve) => setTimeout(resolve, first ? 4000 : 1000));
        return { ranking: [{ outfit: first ? '2' : '1', reason: first ? 'old' : 'new' }] };
      }),
      analyzePhoto: jest.fn(),
    };
    const app = await appWithTwoOutfits({ aiProvider: provider });

    await app.feedback.getState().suggest();
    await app.feedback.getState().suggest();
    await jest.advanceTimersByTimeAsync(1000);
    expect(shownName(app)).toBe('Blue tee');
    await jest.advanceTimersByTimeAsync(3000);
    await app.feedback.getState().settleAi();

    expect(shownName(app)).toBe('Blue tee');
    expect(Object.values(app.feedback.getState().aiReasons)).toEqual(['new']);
  });
});

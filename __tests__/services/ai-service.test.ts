import { saveDailyCap } from '@/data/ai-settings';
import { AiProviderError } from '@/services/ai-provider';
import { AI_RANKING_TIMEOUT_MS } from '@/services/ai-service';

import {
  createMemoryKeyStore,
  createMockAiProvider,
  createTestAiService,
  SECRET_KEY,
  THREE_OUTFITS,
} from '../helpers/fake-ai';

const CONTEXT = { weather: { temperatureC: 12, rainProbability: 60 }, occasion: 'work' as const };
const rank = (service: Awaited<ReturnType<typeof createTestAiService>>['service']) =>
  service.rank(THREE_OUTFITS, CONTEXT, 'Likes colors: blue.');

describe('AI is optional', () => {
  it('No key: outfits come from the rule engine and no request to an AI provider is made', async () => {
    const { service, provider } = await createTestAiService({ keys: createMemoryKeyStore(null) });

    expect(await service.isEnabled()).toBe(false);
    expect(await rank(service)).toEqual({ status: 'skipped', reason: 'no_key' });
    expect(await service.analyzePhoto('file:///photos/a.jpg')).toEqual({
      status: 'skipped',
      reason: 'no_key',
    });
    expect(provider.rankOutfits).not.toHaveBeenCalled();
    expect(provider.analyzePhoto).not.toHaveBeenCalled();
  });

  it('is enabled as soon as a key is stored', async () => {
    const keys = createMemoryKeyStore(null);
    const { service } = await createTestAiService({ keys });
    await keys.set('abc');
    expect(await service.isEnabled()).toBe(true);
  });
});

describe('AI outfit ranking', () => {
  it('reorders the candidates and returns the explanations', async () => {
    const { service } = await createTestAiService();

    const outcome = await rank(service);

    expect(outcome.status).toBe('ranked');
    if (outcome.status !== 'ranked') return;
    expect(outcome.outfits.map((outfit) => outfit.key)).toEqual(['b1|b2', 'a1|a2', 'c1|c2']);
    expect(outcome.reasons).toEqual({ 'b1|b2': 'Fits the weather.' });
  });

  it('Metadata only: the request holds no photos, names, brands, notes, identifiers or key', async () => {
    const { service, provider } = await createTestAiService();
    await rank(service);

    const [request, options] = provider.rankOutfits.mock.calls[0];
    const text = JSON.stringify(request);
    for (const secret of ['Secret', 'file://', 'local-user', SECRET_KEY, 'a1', 'b2']) {
      expect(text).not.toContain(secret);
    }
    expect(options.apiKey).toBe(SECRET_KEY);
    expect(request.context).toEqual(CONTEXT);
    expect(request.profileSummary).toBe('Likes colors: blue.');
  });

  it('keeps outfits beyond the candidates that were sent, after the ranked ones', async () => {
    const many = Array.from({ length: 8 }, (_, index) => THREE_OUTFITS[index % 3]).map(
      (outfit, index) => ({ ...outfit, key: `${outfit.key}#${index}` }),
    );
    const { service } = await createTestAiService({
      provider: createMockAiProvider({ ranking: { ranking: [{ outfit: '5', reason: 'x' }] } }),
    });

    const outcome = await service.rank(many, CONTEXT, '');

    expect(outcome.status).toBe('ranked');
    if (outcome.status !== 'ranked') return;
    expect(outcome.outfits).toHaveLength(8);
    expect(outcome.outfits[0].key).toBe(many[4].key);
    expect(outcome.outfits.slice(5).map((outfit) => outfit.key)).toEqual(
      many.slice(5).map((outfit) => outfit.key),
    );
  });

  it('Invalid AI answer: an item that was not a candidate gives the rule engine order', async () => {
    const provider = createMockAiProvider({
      ranking: { ranking: [{ outfit: '1', items: ['9.9'], reason: 'x' }] },
    });
    const { service } = await createTestAiService({ provider });

    expect(await rank(service)).toEqual({ status: 'failed', reason: 'invalid_answer' });
  });

  it('with fewer than two candidates there is nothing to rank, so no call is spent', async () => {
    const { service, provider } = await createTestAiService();

    expect(await service.rank([THREE_OUTFITS[0]], CONTEXT, '')).toEqual({
      status: 'skipped',
      reason: 'nothing_to_rank',
    });
    expect(await service.rank([], CONTEXT, '')).toEqual({
      status: 'skipped',
      reason: 'nothing_to_rank',
    });
    expect(provider.rankOutfits).not.toHaveBeenCalled();
  });
});

describe('Provider interface', () => {
  it('Switch provider: another provider works without changing any other code', async () => {
    const first = createMockAiProvider({ ranking: { ranking: [{ outfit: '1', reason: 'A' }] } });
    const second = createMockAiProvider({ ranking: { ranking: [{ outfit: '3', reason: 'B' }] } });

    const withFirst = await createTestAiService({ provider: first });
    const withSecond = await createTestAiService({ provider: second });

    const [a, b] = [await rank(withFirst.service), await rank(withSecond.service)];
    expect(a.status === 'ranked' && a.outfits[0].key).toBe('a1|a2');
    expect(b.status === 'ranked' && b.outfits[0].key).toBe('c1|c2');
    expect((await withSecond.service.analyzePhoto('file:///photos/a.jpg')).status).toBe('ok');
  });
});

describe('Fallback on failure', () => {
  it('Provider error: reports a failure so the rule engine outfits stay', async () => {
    const provider = createMockAiProvider({ error: new AiProviderError('unavailable', 'down') });
    const { service } = await createTestAiService({ provider });
    expect(await rank(service)).toEqual({ status: 'failed', reason: 'error' });
  });

  it('Provider error: an unexpected exception is a failure too, not a crash', async () => {
    const provider = createMockAiProvider({ error: new TypeError('Network request failed') });
    const { service } = await createTestAiService({ provider });
    expect(await rank(service)).toEqual({ status: 'failed', reason: 'error' });
  });

  it('a rate limited request is reported as such', async () => {
    const provider = createMockAiProvider({ error: new AiProviderError('rate_limited', 'slow') });
    const { service } = await createTestAiService({ provider });
    expect(await rank(service)).toEqual({ status: 'failed', reason: 'rate_limited' });
  });
});

describe('Daily call cap', () => {
  it('Cap reached: no AI request is sent once the day calls equal the cap', async () => {
    const { service, provider, repositories } = await createTestAiService();
    await saveDailyCap(repositories.settings, 2);

    expect((await rank(service)).status).toBe('ranked');
    expect((await rank(service)).status).toBe('ranked');
    expect(await rank(service)).toEqual({ status: 'skipped', reason: 'cap_reached' });

    expect(provider.rankOutfits).toHaveBeenCalledTimes(2);
  });

  it('counts ranking and photo analysis together', async () => {
    const { service, provider, repositories } = await createTestAiService();
    await saveDailyCap(repositories.settings, 2);

    await rank(service);
    await service.analyzePhoto('file:///photos/a.jpg');

    expect(await rank(service)).toEqual({ status: 'skipped', reason: 'cap_reached' });
    expect(await service.analyzePhoto('file:///photos/a.jpg')).toEqual({
      status: 'skipped',
      reason: 'cap_reached',
    });
    expect(provider.analyzePhoto).toHaveBeenCalledTimes(1);
  });

  it('defaults to 10 calls a day', async () => {
    const { service, provider } = await createTestAiService();
    for (let call = 0; call < 12; call += 1) await rank(service);
    expect(provider.rankOutfits).toHaveBeenCalledTimes(10);
  });

  it('New day: calls are allowed again when the local date changes', async () => {
    const { service, repositories, clock } = await createTestAiService();
    await saveDailyCap(repositories.settings, 1);
    await rank(service);
    expect((await rank(service)).status).toBe('skipped');

    clock.now = new Date(2026, 5, 16, 0, 5, 0);

    expect((await rank(service)).status).toBe('ranked');
  });

  it('counts a failed call, since the provider spent quota on it', async () => {
    const provider = createMockAiProvider({ error: new Error('boom') });
    const { service, repositories } = await createTestAiService({ provider });
    await saveDailyCap(repositories.settings, 1);

    await rank(service);

    expect(await rank(service)).toEqual({ status: 'skipped', reason: 'cap_reached' });
  });
});

describe('AI suggestion path timing', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('a slow provider is given up on after 5 seconds, keeping the rule engine result', async () => {
    expect(AI_RANKING_TIMEOUT_MS).toBe(5000);
    const provider = createMockAiProvider({ delayMs: 30_000 });
    const { service } = await createTestAiService({ provider });

    const pending = rank(service);
    await jest.advanceTimersByTimeAsync(4999);
    let settled = false;
    void pending.then(() => (settled = true));
    await jest.advanceTimersByTimeAsync(0);
    expect(settled).toBe(false);

    await jest.advanceTimersByTimeAsync(1);

    expect(await pending).toEqual({ status: 'failed', reason: 'timeout' });
  });

  it('tells the provider to stop when it times out', async () => {
    const provider = createMockAiProvider({ delayMs: 30_000 });
    const { service } = await createTestAiService({ provider });

    const pending = rank(service);
    await jest.advanceTimersByTimeAsync(5000);
    await pending;

    expect(provider.rankOutfits.mock.calls[0][1].signal.aborted).toBe(true);
  });

  it('an answer that arrives in time is used', async () => {
    const provider = createMockAiProvider({ delayMs: 4000 });
    const { service } = await createTestAiService({ provider });

    const pending = rank(service);
    await jest.advanceTimersByTimeAsync(4000);

    expect((await pending).status).toBe('ranked');
  });

  it('a late answer after the timeout changes nothing', async () => {
    const provider = createMockAiProvider({ delayMs: 6000 });
    const { service } = await createTestAiService({ provider });

    const pending = rank(service);
    await jest.advanceTimersByTimeAsync(5000);
    expect(await pending).toEqual({ status: 'failed', reason: 'timeout' });
    await jest.advanceTimersByTimeAsync(2000);
  });
});

describe('Photo analysis (service)', () => {
  it('sends the photo only when asked, and returns editable suggestions', async () => {
    const { service, provider, photos } = await createTestAiService();

    const outcome = await service.analyzePhoto('file:///photos/jacket.jpg');

    expect(photos.readBase64).toHaveBeenCalledWith('file:///photos/jacket.jpg');
    expect(provider.analyzePhoto.mock.calls[0][0]).toEqual({
      mimeType: 'image/jpeg',
      base64: 'BASE64PHOTO',
    });
    expect(outcome).toEqual({
      status: 'ok',
      suggestion: {
        category: 'outerwear',
        color: 'yellow',
        seasons: [],
        tags: [],
        weatherTags: ['waterproof'],
      },
    });
  });

  it('does not spend a call when the photo cannot be read', async () => {
    const { service, provider, photos, repositories } = await createTestAiService();
    await saveDailyCap(repositories.settings, 1);
    photos.readBase64.mockRejectedValueOnce(new Error('gone'));

    expect(await service.analyzePhoto('file:///photos/gone.jpg')).toEqual({
      status: 'failed',
      reason: 'error',
    });
    expect((await service.analyzePhoto('file:///photos/ok.jpg')).status).toBe('ok');
    expect(provider.analyzePhoto).toHaveBeenCalledTimes(1);
  });

  it('reports an answer it cannot use, a failure, and a provider error', async () => {
    const unusable = await createTestAiService({
      provider: createMockAiProvider({ analysis: 'I cannot tell' }),
    });
    expect(await unusable.service.analyzePhoto('p')).toEqual({
      status: 'failed',
      reason: 'invalid_answer',
    });

    const failing = await createTestAiService({
      provider: createMockAiProvider({ error: new AiProviderError('rate_limited', 'slow') }),
    });
    expect(await failing.service.analyzePhoto('p')).toEqual({
      status: 'failed',
      reason: 'rate_limited',
    });
  });

  it('gives up on a slow photo analysis after its own, longer, timeout', async () => {
    jest.useFakeTimers();
    try {
      const { service } = await createTestAiService({
        provider: createMockAiProvider({ delayMs: 60_000 }),
      });
      const pending = service.analyzePhoto('p');
      await jest.advanceTimersByTimeAsync(20_000);
      expect(await pending).toEqual({ status: 'failed', reason: 'timeout' });
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('The key stays secret', () => {
  it('is never written to the console, even when a call fails', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      jest.spyOn(console, method).mockImplementation(() => undefined),
    );
    const failing = await createTestAiService({
      provider: createMockAiProvider({ error: new AiProviderError('unavailable', 'down') }),
    });
    const working = await createTestAiService();

    await rank(failing.service);
    await rank(working.service);
    await working.service.analyzePhoto('file:///photos/a.jpg');

    const written = spies
      .flatMap((spy) => spy.mock.calls)
      .flat()
      .map(String)
      .join(' ');
    expect(written).not.toContain(SECRET_KEY);
    spies.forEach((spy) => spy.mockRestore());
  });

  it('is read from storage for each call and not kept by the service', async () => {
    const { service, keys } = await createTestAiService();
    await rank(service);
    await rank(service);
    expect(keys.get).toHaveBeenCalledTimes(2);
  });
});

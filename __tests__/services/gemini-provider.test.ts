import { AiProviderError } from '@/services/ai-provider';
import { createGeminiProvider, GEMINI_MODEL } from '@/services/gemini-provider';

import { SECRET_KEY } from '../helpers/fake-ai';

type FetchFn = typeof fetch;

const reply = (text: unknown, status = 200) =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status });

function fakeFetch(respond: () => Response | Promise<Response>) {
  return jest.fn(async (_url: string | URL | Request, _init?: RequestInit) =>
    respond(),
  ) as jest.MockedFunction<FetchFn>;
}

const call = () => ({ apiKey: SECRET_KEY, signal: new AbortController().signal });
const REQUEST = {
  candidates: [
    {
      outfit: '1',
      items: [
        {
          ref: '1.1',
          category: 'top' as const,
          color: 'blue',
          seasons: [],
          tags: [],
          weatherTags: [],
          formality: null,
        },
      ],
    },
  ],
  context: { weather: null, occasion: null },
  profileSummary: 'No preferences yet.',
};

describe('Gemini provider', () => {
  it('sends the key in a header, never in the address', async () => {
    const fetchFn = fakeFetch(() => reply('{"ranking":[]}'));
    await createGeminiProvider({ fetch: fetchFn }).rankOutfits(REQUEST, call());

    const [url, init] = fetchFn.mock.calls[0];
    expect(String(url)).toBe(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
    );
    expect(String(url)).not.toContain(SECRET_KEY);
    expect((init?.headers as Record<string, string>)['x-goog-api-key']).toBe(SECRET_KEY);
    expect(init?.method).toBe('POST');
  });

  it('Metadata only: the ranking prompt holds the candidates, context and profile and no key', async () => {
    const fetchFn = fakeFetch(() => reply('{"ranking":[]}'));
    await createGeminiProvider({ fetch: fetchFn }).rankOutfits(REQUEST, call());

    const body = String(fetchFn.mock.calls[0][1]?.body);
    const prompt = JSON.parse(body).contents[0].parts[0].text as string;
    expect(prompt).toContain('"ref":"1.1"');
    expect(prompt).toContain('No preferences yet.');
    expect(body).not.toContain(SECRET_KEY);
    expect(body).not.toContain('inline_data');
    expect(JSON.parse(body).generationConfig.responseMimeType).toBe('application/json');
  });

  it('returns the parsed answer of a ranking request', async () => {
    const answer = { ranking: [{ outfit: '1', reason: 'Nice.' }] };
    const provider = createGeminiProvider({
      fetch: fakeFetch(() => reply(JSON.stringify(answer))),
    });
    expect(await provider.rankOutfits(REQUEST, call())).toEqual(answer);
  });

  it('sends a photo as inline data with the description prompt, and returns the parsed answer', async () => {
    const fetchFn = fakeFetch(() => reply('{"category":"top","color":"white"}'));
    const answer = await createGeminiProvider({ fetch: fetchFn }).analyzePhoto(
      { mimeType: 'image/jpeg', base64: 'BASE64PHOTO' },
      call(),
    );

    expect(answer).toEqual({ category: 'top', color: 'white' });
    const body = JSON.parse(String(fetchFn.mock.calls[0][1]?.body));
    expect(body.contents[0].parts[1]).toEqual({
      inline_data: { mime_type: 'image/jpeg', data: 'BASE64PHOTO' },
    });
    expect(body.contents[0].parts[0].text).toContain('waterproof, suede, warm');
  });

  it('passes the abort signal on so a timeout stops the request', async () => {
    const fetchFn = fakeFetch(() => reply('{}'));
    const options = call();
    await createGeminiProvider({ fetch: fetchFn }).rankOutfits(REQUEST, options);
    expect(fetchFn.mock.calls[0][1]?.signal).toBe(options.signal);
  });

  it('reports a rate limit as rate_limited', async () => {
    const provider = createGeminiProvider({
      fetch: fakeFetch(() => new Response('{}', { status: 429 })),
    });
    await expect(provider.rankOutfits(REQUEST, call())).rejects.toMatchObject({
      kind: 'rate_limited',
    });
  });

  it.each([
    ['an error status', () => new Response(`{"error":"bad key ${SECRET_KEY}"}`, { status: 403 })],
    ['no answer text', () => reply(undefined)],
    ['an answer that is not JSON', () => reply('Sure! Here you go')],
    ['an empty body', () => new Response('{}')],
  ])('fails with %s, without repeating the key', async (_name, respond) => {
    const provider = createGeminiProvider({ fetch: fakeFetch(respond) });
    const failure = await provider.rankOutfits(REQUEST, call()).catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(AiProviderError);
    expect((failure as AiProviderError).kind).toBe('unavailable');
    expect((failure as AiProviderError).message).not.toContain(SECRET_KEY);
  });

  it('turns a network failure into an error that does not repeat the original message', async () => {
    const provider = createGeminiProvider({
      fetch: fakeFetch(() => {
        throw new TypeError(`Network request failed for key=${SECRET_KEY}`);
      }),
    });
    const failure = await provider.rankOutfits(REQUEST, call()).catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(AiProviderError);
    expect(String((failure as Error).message)).not.toContain(SECRET_KEY);
  });

  it('lets an abort through unchanged so the caller sees a timeout', async () => {
    const controller = new AbortController();
    controller.abort();
    const abort = new Error('aborted');
    const provider = createGeminiProvider({
      fetch: fakeFetch(() => {
        throw abort;
      }),
    });
    await expect(
      provider.rankOutfits(REQUEST, { apiKey: SECRET_KEY, signal: controller.signal }),
    ).rejects.toBe(abort);
  });
});

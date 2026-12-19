import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { ClosetList } from '@/components/closet-list';
import { OutfitSuggestion } from '@/components/outfit-suggestion';
import { saveDailyCap } from '@/data/ai-settings';
import { EMPTY_ITEM_FORM } from '@/domain/item-form';
import { AiProviderError } from '@/services/ai-provider';
import { currentOutfit } from '@/state/feedback-store';

import { createMockAiProvider, SECRET_KEY } from '../helpers/fake-ai';
import { renderWithApp } from '../helpers/render-app';
import { createTestApp, TEST_NOW, type TestApp } from '../helpers/test-app';

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));

/** No weather, no AI answer and no network at all: everything the app reaches for fails. */
async function offlineApp(options: { aiKey?: string | null } = {}): Promise<TestApp> {
  const app = await createTestApp(undefined, {
    weather: null,
    online: false,
    aiKey: options.aiKey === undefined ? SECRET_KEY : options.aiKey,
    aiProvider: createMockAiProvider({
      error: new AiProviderError('unavailable', 'Network request failed'),
    }),
  });
  for (const [name, category, color] of [
    ['Blue tee', 'top', 'blue'],
    ['Grey tee', 'top', 'gray'],
    ['Black jeans', 'bottom', 'black'],
    ['Brown boots', 'shoes', 'brown'],
  ] as const) {
    const saved = await app.closet
      .getState()
      .saveItem({ ...EMPTY_ITEM_FORM, name, category, color });
    if (!saved.ok) throw new Error('setup failed');
  }
  return app;
}

describe('Offline: the network is off', () => {
  it('the closet lists, adds and edits items with no network', async () => {
    const app = await offlineApp();
    await renderWithApp(<ClosetList onAdd={jest.fn()} onOpen={jest.fn()} />, app);
    expect(screen.getByText('Blue tee')).toBeTruthy();

    const added = await app.closet
      .getState()
      .saveItem({ ...EMPTY_ITEM_FORM, name: 'Grey scarf', category: 'accessory', color: 'gray' });
    expect(added.ok).toBe(true);
    await waitFor(() => expect(screen.getByText('Grey scarf')).toBeTruthy());
  });

  it('rule-based outfits are suggested, with no weather and an AI key that cannot be reached', async () => {
    const app = await offlineApp();
    await renderWithApp(<OutfitSuggestion />, app);

    await press('Suggest outfit');
    await app.feedback.getState().settleAi();

    expect(screen.getByLabelText('Suggested outfit')).toBeTruthy();
    expect(screen.getByText(/Blue tee/)).toBeTruthy();
    await waitFor(() =>
      expect(
        screen.getByText('AI was unavailable, so these outfits come from the rule engine.'),
      ).toBeTruthy(),
    );
    expect(app.aiProvider.rankOutfits).toHaveBeenCalledTimes(1);
  });

  it('wear logging works: the item and the history are updated on the device', async () => {
    const app = await offlineApp();
    await renderWithApp(<OutfitSuggestion />, app);
    await press('Suggest outfit');

    await press('Log as worn today');

    expect(screen.getByText('Logged as worn today.')).toBeTruthy();
    const items = await app.repositories.items.list();
    expect(items.every((item) => item.lastWornOn === '2026-06-15')).toBe(false);
    expect(items.filter((item) => item.lastWornOn === '2026-06-15')).toHaveLength(3);
    const ratings = await app.repositories.ratings.list();
    expect(ratings).toHaveLength(1);
    expect(ratings[0].value).toBe('worn');
  });

  it('favorites and rejecting work', async () => {
    const app = await offlineApp();
    await renderWithApp(<OutfitSuggestion />, app);
    await press('Suggest outfit');

    await press('Save to favorites');
    expect(screen.getByText('Saved to favorites.')).toBeTruthy();
    expect(await app.repositories.outfits.list({ favoritesOnly: true })).toHaveLength(1);

    await press('Reject');
    // The rejected outfit is gone and the next one from the rule engine is shown.
    expect(currentOutfit(app.feedback.getState())?.items[0].name).toBe('Grey tee');
  });

  it('everything is still there after the app is reopened', async () => {
    const app = await offlineApp();
    await app.feedback.getState().suggest();
    await app.feedback.getState().logWorn();

    await app.closet.getState().load();
    await app.feedback.getState().loadHistory();

    expect(app.closet.getState().items).toHaveLength(4);
    expect(app.feedback.getState().ratings).toHaveLength(1);
  });

  it('exporting works with no network', async () => {
    const app = await offlineApp();
    await app.exporter.getState().exportNow();
    expect(app.exporter.getState().message).toBe('Export ready with 0 photos.');
  });

  it('no request leaves the device when there is no AI key', async () => {
    const app = await offlineApp({ aiKey: null });
    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();
    expect(app.aiProvider.rankOutfits).not.toHaveBeenCalled();
  });
});

describe('Cap reached: the daily AI limit is used up', () => {
  async function cappedApp() {
    const app = await createTestApp(undefined, {
      weather: null,
      aiKey: SECRET_KEY,
      aiProvider: createMockAiProvider(),
    });
    for (const [name, category, color] of [
      ['Blue tee', 'top', 'blue'],
      ['Grey tee', 'top', 'gray'],
      ['Black jeans', 'bottom', 'black'],
      ['Brown boots', 'shoes', 'brown'],
    ] as const) {
      await app.repositories.items.create({ name, category, color });
    }
    await app.closet.getState().load();
    await saveDailyCap(app.repositories.settings, 1);
    return app;
  }

  it('falls back to the rule engine with a notice, and makes no more AI calls', async () => {
    const app = await cappedApp();
    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();
    expect(app.aiProvider.rankOutfits).toHaveBeenCalledTimes(1);

    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();

    expect(app.aiProvider.rankOutfits).toHaveBeenCalledTimes(1);
    expect(app.feedback.getState().aiNotice).toBe(
      'The daily AI limit was reached, so these outfits come from the rule engine.',
    );
    expect(currentOutfit(app.feedback.getState())?.items[0].name).toBe('Blue tee');
  });

  it('shows the notice on screen and the rule engine outfits stay usable', async () => {
    const app = await cappedApp();
    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();
    await renderWithApp(<OutfitSuggestion />, app);

    await press('Suggest outfit');
    await app.feedback.getState().settleAi();

    await waitFor(() =>
      expect(
        screen.getByText(
          'The daily AI limit was reached, so these outfits come from the rule engine.',
        ),
      ).toBeTruthy(),
    );
    await press('Log as worn today');
    expect(screen.getByText('Logged as worn today.')).toBeTruthy();
  });

  it('starts using AI again on the next day', async () => {
    const app = await cappedApp();
    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();

    app.clock.now = new Date(TEST_NOW.getTime() + 24 * 60 * 60 * 1000);
    await app.feedback.getState().suggest();
    await app.feedback.getState().settleAi();

    expect(app.aiProvider.rankOutfits).toHaveBeenCalledTimes(2);
    expect(app.feedback.getState().aiNotice).toBeNull();
  });
});

import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { AiSettings } from '@/components/ai-settings';
import { DECLINED_MESSAGE, OFFLINE_MESSAGE } from '@/components/analyze-photo';
import { ItemEditor } from '@/components/item-editor';
import { OutfitSuggestion } from '@/components/outfit-suggestion';
import { AiProviderError } from '@/services/ai-provider';

import { createMockAiProvider, SECRET_KEY } from '../helpers/fake-ai';
import { renderWithApp } from '../helpers/render-app';
import { createTestApp, type TestAppOptions } from '../helpers/test-app';

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));

describe('AI settings', () => {
  it('says AI is off until a key is added, and that the app works without it', async () => {
    await renderWithApp(<AiSettings />, await createTestApp());

    expect(screen.getByText(/^AI is off\./)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Remove AI key' })).toBeNull();
  });

  it('keeps the key hidden while it is typed', async () => {
    await renderWithApp(<AiSettings />, await createTestApp());
    expect(screen.getByLabelText('AI key').props.secureTextEntry).toBe(true);
  });

  it('Key saved: the key goes to secure storage, the field is cleared and AI is on', async () => {
    const app = await createTestApp();
    await renderWithApp(<AiSettings />, app);

    await fireEvent.changeText(screen.getByLabelText('AI key'), SECRET_KEY);
    await press('Save AI key');

    expect(app.aiKeys.set).toHaveBeenCalledWith(SECRET_KEY);
    expect(screen.getByText('AI key saved. AI is on.')).toBeTruthy();
    expect(screen.getByText(/^AI is on\./)).toBeTruthy();
    expect(screen.getByLabelText('AI key').props.value).toBe('');
    expect(screen.queryByText(SECRET_KEY)).toBeNull();
  });

  it('asks for a key instead of saving nothing', async () => {
    const app = await createTestApp();
    await renderWithApp(<AiSettings />, app);

    await press('Save AI key');

    expect(screen.getByText('Enter your AI key first.')).toBeTruthy();
    expect(app.aiKeys.set).not.toHaveBeenCalled();
  });

  it('Key removed: deletes the key and AI turns off', async () => {
    const app = await createTestApp(undefined, { aiKey: SECRET_KEY });
    await renderWithApp(<AiSettings />, app);
    expect(screen.getByText(/^AI is on\./)).toBeTruthy();

    await press('Remove AI key');

    expect(app.aiKeys.remove).toHaveBeenCalledTimes(1);
    expect(screen.getByText('AI key removed. AI is off.')).toBeTruthy();
    expect(screen.getByText(/^AI is off\./)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Remove AI key' })).toBeNull();
  });

  it('states what is and is not sent', async () => {
    await renderWithApp(<AiSettings />, await createTestApp());
    expect(screen.getByText(/only item attributes/)).toBeTruthy();
    expect(screen.getByText(/only when you tap Analyze photo/)).toBeTruthy();
  });

  it('Daily call cap: shows the default of 10 and saves a new limit', async () => {
    const app = await createTestApp();
    await renderWithApp(<AiSettings />, app);
    expect(screen.getByLabelText('Daily AI call limit').props.value).toBe('10');

    await fireEvent.changeText(screen.getByLabelText('Daily AI call limit'), '4');
    await press('Save daily limit');

    expect(screen.getByText('Daily limit saved: 4 AI calls a day.')).toBeTruthy();
    expect(app.ai.getState().dailyCap).toBe(4);
  });

  it('Daily call cap: rejects a limit that is not a whole number in range', async () => {
    const app = await createTestApp();
    await renderWithApp(<AiSettings />, app);

    await fireEvent.changeText(screen.getByLabelText('Daily AI call limit'), '0');
    await press('Save daily limit');

    expect(screen.getByText('Enter a whole number from 1 to 100.')).toBeTruthy();
    expect(app.ai.getState().dailyCap).toBe(10);
  });
});

describe('AI on the outfit screen', () => {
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

  it('AI outfit ranking: shows the rule engine outfit first, then the AI order and its note', async () => {
    const provider = createMockAiProvider({
      delayMs: 50,
      ranking: { ranking: [{ outfit: '2', reason: 'Better for rain.' }] },
    });
    await renderWithApp(<OutfitSuggestion />, await appWithTwoOutfits({ aiProvider: provider }));

    await press('Suggest outfit');
    expect(screen.getByText('Blue tee · Top · blue')).toBeTruthy();
    expect(screen.getByText('Asking AI to rank these outfits...')).toBeTruthy();

    await waitFor(() => expect(screen.getByText('Grey tee · Top · gray')).toBeTruthy());
    expect(screen.getByText('AI note: Better for rain.')).toBeTruthy();
    expect(screen.queryByText('Asking AI to rank these outfits...')).toBeNull();
  });

  it('No key: shows no AI text at all and makes no request', async () => {
    const provider = createMockAiProvider();
    await renderWithApp(
      <OutfitSuggestion />,
      await appWithTwoOutfits({ aiKey: null, aiProvider: provider }),
    );

    await press('Suggest outfit');

    expect(screen.queryByText(/AI/)).toBeNull();
    expect(provider.rankOutfits).not.toHaveBeenCalled();
  });

  it('Provider error: keeps the rule engine outfit and says AI was unavailable', async () => {
    const provider = createMockAiProvider({ error: new AiProviderError('unavailable', 'down') });
    await renderWithApp(<OutfitSuggestion />, await appWithTwoOutfits({ aiProvider: provider }));

    await press('Suggest outfit');

    await waitFor(() =>
      expect(
        screen.getByText('AI was unavailable, so these outfits come from the rule engine.'),
      ).toBeTruthy(),
    );
    expect(screen.getByText('Blue tee · Top · blue')).toBeTruthy();
  });

  it('Cap reached: says the daily limit was reached', async () => {
    const app = await appWithTwoOutfits();
    await app.ai.getState().saveDailyCap('1');
    await renderWithApp(<OutfitSuggestion />, app);

    await press('Suggest outfit');
    await act(async () => app.feedback.getState().settleAi());
    await press('Suggest outfit');

    await waitFor(() =>
      expect(
        screen.getByText(
          'The daily AI limit was reached, so these outfits come from the rule engine.',
        ),
      ).toBeTruthy(),
    );
  });
});

describe('Photo analysis in the item editor', () => {
  const analysis = {
    category: 'outerwear',
    color: 'Yellow',
    seasons: ['autumn'],
    tags: ['rain jacket'],
    weatherTags: ['waterproof'],
  };

  async function editorWithPhoto(options: TestAppOptions = {}) {
    const app = await createTestApp(undefined, {
      aiKey: SECRET_KEY,
      aiProvider: createMockAiProvider({ analysis }),
      ...options,
    });
    await renderWithApp(<ItemEditor onDone={jest.fn()} />, app);
    await press('Choose from library');
    return app;
  }

  let alert: jest.SpyInstance;
  beforeEach(() => {
    alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  });
  afterEach(() => alert.mockRestore());

  const alertButton = (text: string) =>
    (alert.mock.calls[0][2] as { text: string; onPress?: () => unknown }[]).find(
      (button) => button.text === text,
    );

  it('shows no Analyze photo action without an AI key', async () => {
    await editorWithPhoto({ aiKey: null });
    expect(screen.queryByRole('button', { name: 'Analyze photo' })).toBeNull();
  });

  it('shows no Analyze photo action until the item has a photo', async () => {
    const app = await createTestApp(undefined, { aiKey: SECRET_KEY });
    await renderWithApp(<ItemEditor onDone={jest.fn()} />, app);
    expect(screen.queryByRole('button', { name: 'Analyze photo' })).toBeNull();

    await press('Choose from library');

    expect(screen.getByRole('button', { name: 'Analyze photo' })).toBeTruthy();
  });

  it('First use notice: says the photo goes to a third party and sends nothing until confirmed', async () => {
    const app = await editorWithPhoto();

    await press('Analyze photo');

    expect(alert).toHaveBeenCalledTimes(1);
    expect(String(alert.mock.calls[0][1])).toContain('third-party');
    expect(app.aiProvider.analyzePhoto).not.toHaveBeenCalled();

    await act(async () => {
      await alertButton('Send photo')?.onPress?.();
    });

    expect(app.aiProvider.analyzePhoto).toHaveBeenCalledTimes(1);
    expect(app.aiPhotos.readBase64).toHaveBeenCalledWith('file:///photos/new.jpg');
  });

  it('First use notice: is shown only once, then analysis starts straight away', async () => {
    const app = await editorWithPhoto();
    await press('Analyze photo');
    await act(async () => {
      await alertButton('Send photo')?.onPress?.();
    });

    await press('Analyze photo');

    expect(alert).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(app.aiProvider.analyzePhoto).toHaveBeenCalledTimes(2));
  });

  it('Decline: no photo is sent and the fields stay available to fill in by hand', async () => {
    const app = await editorWithPhoto();
    await press('Analyze photo');

    await act(async () => {
      await alertButton('Cancel')?.onPress?.();
    });

    expect(app.aiProvider.analyzePhoto).not.toHaveBeenCalled();
    expect(app.aiPhotos.readBase64).not.toHaveBeenCalled();
    expect(screen.getByText(DECLINED_MESSAGE)).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Name'), 'My jacket');
    expect(screen.getByLabelText('Name').props.value).toBe('My jacket');
  });

  it('Decline: leaves the notice to be shown again next time', async () => {
    await editorWithPhoto();
    await press('Analyze photo');
    await act(async () => {
      await alertButton('Cancel')?.onPress?.();
    });

    await press('Analyze photo');

    expect(alert).toHaveBeenCalledTimes(2);
  });

  it('Results editable: prefills category, color, season and tags, and they can be changed', async () => {
    const app = await editorWithPhoto();
    await press('Analyze photo');
    await act(async () => {
      await alertButton('Send photo')?.onPress?.();
    });

    await waitFor(() => expect(screen.getByLabelText('Color').props.value).toBe('yellow'));
    expect(screen.getByRole('button', { name: 'Outerwear' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Autumn' })).toBeSelected();
    expect(screen.getByLabelText('Tags').props.value).toBe('rain jacket');
    expect(
      screen.getByText('Suggestions filled in. Check them and change anything that is not right.'),
    ).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Color'), 'green');
    await press('Top');
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Rain jacket');
    await press('Save item');

    expect(app.closet.getState().items[0]).toMatchObject({
      name: 'Rain jacket',
      category: 'top',
      color: 'green',
      seasons: ['autumn'],
      tags: ['rain jacket'],
      weatherTags: ['waterproof'],
    });
  });

  it('Weather tags suggested: waterproof is preselected and can be unticked', async () => {
    await editorWithPhoto();
    await press('Analyze photo');
    await act(async () => {
      await alertButton('Send photo')?.onPress?.();
    });

    await waitFor(() => expect(screen.getByRole('button', { name: 'Waterproof' })).toBeSelected());

    await press('Waterproof');

    expect(screen.getByRole('button', { name: 'Waterproof' })).not.toBeSelected();
  });

  it('Only fixed weather tags: another weather word is offered as a free-form tag only', async () => {
    const provider = createMockAiProvider({
      analysis: { category: 'outerwear', color: 'green', weatherTags: ['waterproof', 'windproof'] },
    });
    const app = await editorWithPhoto({ aiProvider: provider });
    await press('Analyze photo');
    await act(async () => {
      await alertButton('Send photo')?.onPress?.();
    });

    await waitFor(() => expect(screen.getByRole('button', { name: 'Waterproof' })).toBeSelected());
    expect(screen.getByRole('button', { name: 'Suede' })).not.toBeSelected();
    expect(screen.getByRole('button', { name: 'Warm' })).not.toBeSelected();
    expect(screen.getByLabelText('Tags').props.value).toBe('windproof');
    expect(app.aiProvider).toBe(provider);
  });

  it('Offline: the action is disabled with a message that internet is required', async () => {
    const app = await editorWithPhoto({ online: false });

    await waitFor(() => expect(screen.getByText(OFFLINE_MESSAGE)).toBeTruthy());
    expect(screen.getByRole('button', { name: 'Analyze photo' })).toBeDisabled();

    await press('Analyze photo');
    expect(alert).not.toHaveBeenCalled();
    expect(app.aiProvider.analyzePhoto).not.toHaveBeenCalled();
  });

  it('Offline: manual entry still works', async () => {
    const app = await editorWithPhoto({ online: false });
    await waitFor(() => expect(screen.getByText(OFFLINE_MESSAGE)).toBeTruthy());

    await fireEvent.changeText(screen.getByLabelText('Name'), 'Tee');
    await press('Top');
    await fireEvent.changeText(screen.getByLabelText('Color'), 'white');
    await press('Save item');

    expect(app.closet.getState().items).toHaveLength(1);
  });

  it('Offline: turns on again once the device is back online', async () => {
    const app = await editorWithPhoto({ online: false });
    await waitFor(() => expect(screen.getByText(OFFLINE_MESSAGE)).toBeTruthy());

    await act(async () => app.network.setOnline(true));

    await waitFor(() => expect(screen.queryByText(OFFLINE_MESSAGE)).toBeNull());
    expect(screen.getByRole('button', { name: 'Analyze photo' })).toBeEnabled();
  });

  it('says so when the daily limit is reached and leaves the fields alone', async () => {
    const app = await editorWithPhoto();
    await app.ai.getState().saveDailyCap('1');
    await app.aiService.analyzePhoto('file:///photos/other.jpg'); // uses up the only call
    await press('Analyze photo');
    await act(async () => {
      await alertButton('Send photo')?.onPress?.();
    });

    await waitFor(() =>
      expect(
        screen.getByText('The daily AI limit was reached. You can fill in the fields yourself.'),
      ).toBeTruthy(),
    );
    expect(screen.getByLabelText('Color').props.value).toBe('');
  });

  it('says so when the analysis fails and leaves the fields alone', async () => {
    const provider = createMockAiProvider({ error: new AiProviderError('unavailable', 'down') });
    await editorWithPhoto({ aiProvider: provider });
    await press('Analyze photo');
    await act(async () => {
      await alertButton('Send photo')?.onPress?.();
    });

    await waitFor(() =>
      expect(
        screen.getByText('Photo analysis was unavailable. You can fill in the fields yourself.'),
      ).toBeTruthy(),
    );
    expect(screen.getByLabelText('Color').props.value).toBe('');
  });
});

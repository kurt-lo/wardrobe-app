import { act, fireEvent, screen } from '@testing-library/react-native';
import { Alert, ScrollView } from 'react-native';

import { CAMERA_DENIED_MESSAGE, ItemEditor } from '@/components/item-editor';
import { EMPTY_ITEM_FORM } from '@/domain/item-form';

import { renderApp, renderWithApp } from '../helpers/render-app';
import { createFakePhotos, createTestApp } from '../helpers/test-app';

async function press(name: string) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

async function fillRequired() {
  await fireEvent.changeText(screen.getByLabelText('Name'), 'White tee');
  await press('Top');
  await fireEvent.changeText(screen.getByLabelText('Color'), 'white');
}

describe('Item attributes (item form)', () => {
  it('Save with required fields: the item is stored and the form closes', async () => {
    const onDone = jest.fn();
    const { closet } = await renderApp(<ItemEditor onDone={onDone} />);

    await fillRequired();
    await press('Save item');

    expect(closet.getState().items).toHaveLength(1);
    expect(closet.getState().items[0]).toMatchObject({
      name: 'White tee',
      category: 'top',
      color: 'white',
      status: 'active',
    });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('Missing required field: nothing is saved and each missing field is named', async () => {
    const onDone = jest.fn();
    const { closet } = await renderApp(<ItemEditor onDone={onDone} />);

    await press('Save item');

    expect(screen.getByText('Name is required')).toBeTruthy();
    expect(screen.getByText('Category is required')).toBeTruthy();
    expect(screen.getByText('Color is required')).toBeTruthy();
    expect(closet.getState().items).toEqual([]);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('Missing required field: only the field that is missing is flagged, and typing clears the message', async () => {
    await renderApp(<ItemEditor onDone={jest.fn()} />);
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Tee');
    await press('Top');

    await press('Save item');
    expect(screen.queryByText('Name is required')).toBeNull();
    expect(screen.queryByText('Category is required')).toBeNull();
    expect(screen.getByText('Color is required')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Color'), 'white');
    expect(screen.queryByText('Color is required')).toBeNull();
  });

  it('Missing required field: a failed save scrolls to the first missing field, every time', async () => {
    const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(() => {});
    scrollTo.mockClear();
    await renderApp(<ItemEditor onDone={jest.fn()} />);
    for (const [field, y] of [
      ['name', 400],
      ['category', 500],
      ['color', 600],
    ] as const) {
      await fireEvent(screen.getByTestId(`required-${field}`), 'layout', {
        nativeEvent: { layout: { x: 0, y, width: 300, height: 90 } },
      });
    }

    await press('Save item');
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ y: 400 }));

    await fireEvent.changeText(screen.getByLabelText('Name'), 'Tee');
    await press('Top');
    expect(scrollTo).toHaveBeenCalledTimes(1);

    await press('Save item');
    await press('Save item');
    expect(scrollTo).toHaveBeenCalledTimes(3);
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ y: 600 }));
    scrollTo.mockRestore();
  });

  it('Optional fields blank: the item is stored with those fields empty', async () => {
    const { closet } = await renderApp(<ItemEditor onDone={jest.fn()} />);

    await fillRequired();
    await press('Save item');

    expect(closet.getState().items[0]).toMatchObject({
      seasons: [],
      tags: [],
      weatherTags: [],
      brand: null,
      size: null,
      formality: null,
      notes: null,
      photoPath: null,
    });
  });

  it('stores the optional attributes that are filled in, including season, formality and a quick-picked color', async () => {
    const { closet } = await renderApp(<ItemEditor onDone={jest.fn()} />);

    await fireEvent.changeText(screen.getByLabelText('Name'), 'Wool coat');
    await press('Outerwear');
    await press('Navy');
    await press('Winter');
    await press('Formal');
    await press('Damaged');
    await fireEvent.changeText(screen.getByLabelText('Tags'), 'cozy, wool');
    await fireEvent.changeText(screen.getByLabelText('Brand'), 'Acme');
    await fireEvent.changeText(screen.getByLabelText('Size'), 'M');
    await fireEvent.changeText(screen.getByLabelText('Notes'), 'Gift');
    await press('Save item');

    expect(closet.getState().items[0]).toMatchObject({
      name: 'Wool coat',
      category: 'outerwear',
      color: 'navy',
      seasons: ['winter'],
      formality: 'formal',
      status: 'damaged',
      tags: ['cozy', 'wool'],
      brand: 'Acme',
      size: 'M',
      notes: 'Gift',
    });
  });

  it('selecting a chosen formality or season again clears it', async () => {
    const { closet } = await renderApp(<ItemEditor onDone={jest.fn()} />);
    await fillRequired();
    await press('Formal');
    await press('Formal');
    await press('Winter');
    await press('Winter');
    await press('Save item');

    expect(closet.getState().items[0]).toMatchObject({ formality: null, seasons: [] });
  });
});

describe('Weather tags (item form)', () => {
  it('Set weather tag: selecting waterproof gives the item the waterproof tag', async () => {
    const { closet } = await renderApp(<ItemEditor onDone={jest.fn()} />);
    await fillRequired();

    await press('Waterproof');
    expect(screen.getByRole('button', { name: 'Waterproof' })).toBeSelected();
    await press('Save item');

    expect(closet.getState().items[0].weatherTags).toEqual(['waterproof']);
  });

  it('Free text does not count: typing the tag "Waterproof jacket" does not set the waterproof weather tag', async () => {
    const { closet } = await renderApp(<ItemEditor onDone={jest.fn()} />);
    await fillRequired();

    await fireEvent.changeText(screen.getByLabelText('Tags'), 'Waterproof jacket');
    expect(screen.getByRole('button', { name: 'Waterproof' })).not.toBeSelected();
    await press('Save item');

    expect(closet.getState().items[0]).toMatchObject({
      tags: ['Waterproof jacket'],
      weatherTags: [],
    });
  });

  it('offers exactly the three weather tags in their own selector, apart from the free-form tags field', async () => {
    await renderApp(<ItemEditor onDone={jest.fn()} />);
    const group = screen.getByLabelText('Weather tags');
    expect(group).toBeTruthy();
    for (const tag of ['Waterproof', 'Suede', 'Warm']) {
      expect(screen.getByRole('button', { name: tag })).toBeTruthy();
    }
    expect(screen.getByLabelText('Tags')).toBeTruthy();
  });
});

describe('Item photos (item form)', () => {
  it('Take a photo: the photo is attached to the item and saved with it', async () => {
    const photos = createFakePhotos();
    const { closet } = await renderApp(<ItemEditor onDone={jest.fn()} />, photos);
    await fillRequired();

    await press('Take photo');
    expect(photos.takePhoto).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Item photo')).toBeTruthy();
    await press('Save item');

    expect(closet.getState().items[0]).toMatchObject({
      photoPath: 'file:///photos/new.jpg',
      thumbnailPath: 'file:///photos/new-thumb.jpg',
    });
    expect(photos.deletePhotos).not.toHaveBeenCalled();
  });

  it('Camera permission denied: a message is shown and the item can still be saved without a photo', async () => {
    const photos = createFakePhotos({ status: 'permission_denied' });
    const { closet } = await renderApp(<ItemEditor onDone={jest.fn()} />, photos);
    await fillRequired();

    await press('Take photo');
    expect(screen.getByText(CAMERA_DENIED_MESSAGE)).toBeTruthy();
    expect(screen.queryByLabelText('Item photo')).toBeNull();
    await press('Save item');

    expect(closet.getState().items[0].photoPath).toBeNull();
  });

  it('Camera permission denied: the user can still choose a photo from the library', async () => {
    const photos = createFakePhotos();
    photos.takePhoto.mockResolvedValue({ status: 'permission_denied' });
    const { closet } = await renderApp(<ItemEditor onDone={jest.fn()} />, photos);
    await fillRequired();

    await press('Take photo');
    await press('Choose from library');
    expect(screen.queryByText(CAMERA_DENIED_MESSAGE)).toBeNull();
    await press('Save item');

    expect(photos.choosePhoto).toHaveBeenCalledTimes(1);
    expect(closet.getState().items[0].photoPath).toBe('file:///photos/new.jpg');
  });

  it('a cancelled pick changes nothing', async () => {
    const photos = createFakePhotos({ status: 'cancelled' });
    await renderApp(<ItemEditor onDone={jest.fn()} />, photos);
    await press('Choose from library');
    expect(screen.queryByLabelText('Item photo')).toBeNull();
  });

  it('choosing a second photo removes the first, which was never saved', async () => {
    const photos = createFakePhotos();
    await renderApp(<ItemEditor onDone={jest.fn()} />, photos);

    await press('Choose from library');
    await press('Choose from library');

    expect(photos.deletePhotos).toHaveBeenCalledWith([
      'file:///photos/new.jpg',
      'file:///photos/new-thumb.jpg',
    ]);
  });

  it('Remove photo: an unsaved photo is deleted and the preview goes away', async () => {
    const photos = createFakePhotos();
    await renderApp(<ItemEditor onDone={jest.fn()} />, photos);
    await press('Choose from library');

    await press('Remove photo');

    expect(screen.queryByLabelText('Item photo')).toBeNull();
    expect(photos.deletePhotos).toHaveBeenCalledTimes(1);
  });

  it('leaving without saving removes photos picked in the editor', async () => {
    const photos = createFakePhotos();
    const { unmount } = await renderApp(<ItemEditor onDone={jest.fn()} />, photos);
    await press('Take photo');

    await unmount();

    expect(photos.deletePhotos).toHaveBeenCalledWith([
      'file:///photos/new.jpg',
      'file:///photos/new-thumb.jpg',
    ]);
  });

  it('Cancel closes the form without saving anything', async () => {
    const onDone = jest.fn();
    const { closet } = await renderApp(<ItemEditor onDone={onDone} />);
    await fillRequired();

    await press('Cancel');

    expect(onDone).toHaveBeenCalledTimes(1);
    expect(closet.getState().items).toEqual([]);
  });
});

describe('Edit, retire and delete items (editor)', () => {
  /** An app that already holds one item, optionally with a photo. */
  async function appWithItem(withPhoto: boolean, status: 'active' | 'damaged' = 'active') {
    const photos = createFakePhotos();
    const app = await createTestApp(photos);
    const saved = await app.closet.getState().saveItem({
      ...EMPTY_ITEM_FORM,
      name: 'Rain jacket',
      category: 'outerwear',
      color: 'navy',
      status,
      photoPath: withPhoto ? 'file:///photos/jacket.jpg' : null,
      thumbnailPath: withPhoto ? 'file:///photos/jacket-thumb.jpg' : null,
    });
    if (!saved.ok) throw new Error('setup failed');
    return { app, photos, item: saved.item };
  }

  it('shows the item being edited and saves changes to any attribute', async () => {
    const { app, item } = await appWithItem(false);
    const onDone = jest.fn();
    await renderWithApp(<ItemEditor itemId={item.id} onDone={onDone} />, app);

    expect(screen.getByLabelText('Name').props.value).toBe('Rain jacket');
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Storm jacket');
    await press('Save changes');

    expect(app.closet.getState().items[0].name).toBe('Storm jacket');
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('Change status: marking an item in laundry and then active again is saved', async () => {
    const { app, item } = await appWithItem(false);
    await renderWithApp(<ItemEditor itemId={item.id} onDone={jest.fn()} />, app);

    await press('In laundry');
    await press('Save changes');
    expect(app.closet.getState().items[0].status).toBe('in_laundry');

    await press('Active');
    await press('Save changes');
    expect(app.closet.getState().items[0].status).toBe('active');
  });

  it('Repair: a damaged item can be changed back to active', async () => {
    const { app, item } = await appWithItem(false, 'damaged');
    await renderWithApp(<ItemEditor itemId={item.id} onDone={jest.fn()} />, app);

    await press('Active');
    await press('Save changes');

    expect(app.closet.getState().items[0].status).toBe('active');
  });

  it('Delete with confirmation: asks first, then removes the item and its photo', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const { app, photos, item } = await appWithItem(true);
    const onDone = jest.fn();
    await renderWithApp(<ItemEditor itemId={item.id} onDone={onDone} />, app);

    await press('Delete item');

    expect(alert).toHaveBeenCalledTimes(1);
    expect(app.closet.getState().items).toHaveLength(1); // nothing is deleted before confirming
    const confirm = (alert.mock.calls[0][2] ?? []).find((button) => button.text === 'Delete');
    await act(async () => {
      await confirm?.onPress?.();
    });

    expect(app.closet.getState().items).toEqual([]);
    expect(photos.deletePhotos).toHaveBeenCalledWith([
      'file:///photos/jacket.jpg',
      'file:///photos/jacket-thumb.jpg',
    ]);
    expect(onDone).toHaveBeenCalledTimes(1);
    alert.mockRestore();
  });

  it('Delete with confirmation: the dialog offers Cancel, which keeps the item and its photo', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const { app, photos, item } = await appWithItem(true);
    const onDone = jest.fn();
    await renderWithApp(<ItemEditor itemId={item.id} onDone={onDone} />, app);

    await press('Delete item');
    const cancel = (alert.mock.calls[0][2] ?? []).find((button) => button.text === 'Cancel');
    expect(cancel?.style).toBe('cancel');

    expect(app.closet.getState().items).toHaveLength(1);
    expect(photos.deletePhotos).not.toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
    alert.mockRestore();
  });

  it('a new item has no delete button', async () => {
    await renderApp(<ItemEditor onDone={jest.fn()} />);
    expect(screen.queryByRole('button', { name: 'Delete item' })).toBeNull();
  });

  it('tells the user when the item no longer exists', async () => {
    const onDone = jest.fn();
    await renderApp(<ItemEditor itemId="ghost" onDone={onDone} />);

    expect(screen.getByText('This item no longer exists.')).toBeTruthy();
    await press('Back to closet');
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});

import { EMPTY_ITEM_FORM, type ItemFormValues } from '@/domain/item-form';

import { createFakePhotos, createTestApp } from '../helpers/test-app';

const TEE: ItemFormValues = {
  ...EMPTY_ITEM_FORM,
  name: 'White tee',
  category: 'top',
  color: 'white',
};

describe('closet store', () => {
  it('Save with required fields: the item is stored and appears in the closet', async () => {
    const { closet } = await createTestApp();

    const result = await closet.getState().saveItem(TEE);

    expect(result.ok).toBe(true);
    expect(closet.getState().items.map((item) => item.name)).toEqual(['White tee']);
  });

  it('Missing required field: the item is not saved and the missing fields are identified', async () => {
    const { closet, repositories } = await createTestApp();

    const result = await closet.getState().saveItem({ ...TEE, name: '', color: '' });

    expect(result).toEqual({ ok: false, missing: ['name', 'color'] });
    expect(closet.getState().items).toEqual([]);
    expect(await repositories.items.list()).toEqual([]);
  });

  it('Optional fields blank: the item is stored with those fields empty', async () => {
    const { closet } = await createTestApp();

    await closet.getState().saveItem(TEE);

    expect(closet.getState().items[0]).toMatchObject({
      seasons: [],
      tags: [],
      brand: null,
      size: null,
      formality: null,
      notes: null,
      photoPath: null,
      thumbnailPath: null,
    });
  });

  it('Add item offline: with no network and a photo, the item is saved on the device', async () => {
    const offline = jest.fn(() => Promise.reject(new Error('Network request failed')));
    const original = globalThis.fetch;
    globalThis.fetch = offline as unknown as typeof fetch;
    try {
      const { closet } = await createTestApp();

      const result = await closet.getState().saveItem({
        ...TEE,
        photoPath: 'file:///photos/a.jpg',
        thumbnailPath: 'file:///photos/a-t.jpg',
      });

      expect(result.ok).toBe(true);
      expect(closet.getState().items[0].photoPath).toBe('file:///photos/a.jpg');
      expect(offline).not.toHaveBeenCalled();
    } finally {
      globalThis.fetch = original;
    }
  });

  it('Offline add and edit: editing an item needs no network either', async () => {
    const offline = jest.fn(() => Promise.reject(new Error('Network request failed')));
    const original = globalThis.fetch;
    globalThis.fetch = offline as unknown as typeof fetch;
    try {
      const { closet } = await createTestApp();
      const created = await closet.getState().saveItem(TEE);
      if (!created.ok) throw new Error('setup failed');

      await closet.getState().saveItem({ ...TEE, name: 'Grey tee' }, created.item.id);

      expect(closet.getState().items[0].name).toBe('Grey tee');
      expect(offline).not.toHaveBeenCalled();
    } finally {
      globalThis.fetch = original;
    }
  });

  it('Change status: marking an item in laundry saves the new status', async () => {
    const { closet } = await createTestApp();
    const created = await closet.getState().saveItem(TEE);
    if (!created.ok) throw new Error('setup failed');

    await closet.getState().saveItem({ ...TEE, status: 'in_laundry' }, created.item.id);

    expect(closet.getState().items[0].status).toBe('in_laundry');
  });

  it('Edit: replacing the photo removes the old photo files', async () => {
    const { closet, photos } = await createTestApp();
    const created = await closet
      .getState()
      .saveItem({ ...TEE, photoPath: 'old.jpg', thumbnailPath: 'old-t.jpg' });
    if (!created.ok) throw new Error('setup failed');

    await closet
      .getState()
      .saveItem({ ...TEE, photoPath: 'new.jpg', thumbnailPath: 'new-t.jpg' }, created.item.id);

    expect(photos.deletePhotos).toHaveBeenCalledWith(['old.jpg', 'old-t.jpg']);
  });

  it('Edit: keeping the same photo removes nothing', async () => {
    const { closet, photos } = await createTestApp();
    const withPhoto = { ...TEE, photoPath: 'a.jpg', thumbnailPath: 'a-t.jpg' };
    const created = await closet.getState().saveItem(withPhoto);
    if (!created.ok) throw new Error('setup failed');

    await closet.getState().saveItem({ ...withPhoto, name: 'Renamed' }, created.item.id);

    expect(photos.deletePhotos).not.toHaveBeenCalled();
  });

  it('Edit: removing the photo removes its files', async () => {
    const { closet, photos } = await createTestApp();
    const created = await closet
      .getState()
      .saveItem({ ...TEE, photoPath: 'a.jpg', thumbnailPath: 'a-t.jpg' });
    if (!created.ok) throw new Error('setup failed');

    await closet
      .getState()
      .saveItem({ ...TEE, photoPath: null, thumbnailPath: null }, created.item.id);

    expect(photos.deletePhotos).toHaveBeenCalledWith(['a.jpg', 'a-t.jpg']);
    expect(closet.getState().items[0].photoPath).toBeNull();
  });

  it('Edit: saving an item that was deleted meanwhile is an error', async () => {
    const { closet } = await createTestApp();
    await expect(closet.getState().saveItem(TEE, 'ghost')).rejects.toThrow(/no longer exists/);
  });

  it('Delete with confirmation: the item and its photo are removed and past outfits still display', async () => {
    const { closet, photos, repositories } = await createTestApp();
    const created = await closet
      .getState()
      .saveItem({ ...TEE, photoPath: 'a.jpg', thumbnailPath: 'a-t.jpg' });
    if (!created.ok) throw new Error('setup failed');
    const outfit = await repositories.outfits.create({ itemIds: [created.item.id] });

    const deleted = await closet.getState().deleteItem(created.item.id);

    expect(deleted).toBe(true);
    expect(closet.getState().items).toEqual([]);
    expect(photos.deletePhotos).toHaveBeenCalledWith(['a.jpg', 'a-t.jpg']);
    expect((await repositories.outfits.get(outfit.id))?.items[0]).toMatchObject({
      itemId: null,
      name: 'White tee',
    });
  });

  it('deleting an unknown item removes no photos', async () => {
    const photos = createFakePhotos();
    const { closet } = await createTestApp(photos);
    expect(await closet.getState().deleteItem('ghost')).toBe(false);
    expect(photos.deletePhotos).not.toHaveBeenCalled();
  });

  it('keeps filters in the store and resets them', async () => {
    const { closet } = await createTestApp();
    closet.getState().setFilters({ category: 'shoes', query: 'run' });
    closet.getState().setFilters({ status: 'damaged' });
    expect(closet.getState().filters).toMatchObject({
      category: 'shoes',
      query: 'run',
      status: 'damaged',
    });

    closet.getState().resetFilters();
    expect(closet.getState().filters).toMatchObject({
      category: null,
      query: '',
      status: 'default',
    });
  });
});

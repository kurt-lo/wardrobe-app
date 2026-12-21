import { act, fireEvent, screen, within } from '@testing-library/react-native';

import { ClosetList } from '@/components/closet-list';
import { EMPTY_ITEM_FORM, type ItemFormValues } from '@/domain/item-form';

import { renderWithApp } from '../helpers/render-app';
import { createTestApp } from '../helpers/test-app';

function form(patch: Partial<ItemFormValues>): ItemFormValues {
  return { ...EMPTY_ITEM_FORM, category: 'top', color: 'white', ...patch };
}

async function appWith(...items: Partial<ItemFormValues>[]) {
  const app = await createTestApp();
  for (const item of items) await app.closet.getState().saveItem(form(item));
  await app.closet.getState().load();
  return app;
}

const card = (label: string) => screen.queryByRole('button', { name: label });
/** The filter groups are collapsed until the Filters button is pressed. */
const openFilters = () => fireEvent.press(screen.getByRole('button', { name: /^Filters/ }));

describe('Browse, search and filter (closet list)', () => {
  it('shows an empty closet message, and an Add item button that opens the form', async () => {
    const onAdd = jest.fn();
    await renderWithApp(<ClosetList onAdd={onAdd} onOpen={jest.fn()} />, await appWith());

    expect(screen.getByText('Your closet is empty. Add your first item.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Add item' }));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it('lists every item with its category and color, and opens one when it is tapped', async () => {
    const app = await appWith(
      { name: 'Tee', color: 'white' },
      { name: 'Runners', category: 'shoes', color: 'black' },
    );
    const onOpen = jest.fn();
    await renderWithApp(<ClosetList onAdd={jest.fn()} onOpen={onOpen} />, app);

    expect(card('Tee, Top, white')).toBeTruthy();
    expect(card('Runners, Shoes, black')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Runners, Shoes, black' }));
    expect(onOpen).toHaveBeenCalledWith(app.closet.getState().items[1].id);
  });

  it('Filter by category: only items in category shoes are listed', async () => {
    const app = await appWith({ name: 'Tee' }, { name: 'Runners', category: 'shoes' });
    await renderWithApp(<ClosetList onAdd={jest.fn()} onOpen={jest.fn()} />, app);
    await openFilters();

    await fireEvent.press(
      within(screen.getByLabelText('Filter by category')).getByRole('button', { name: 'Shoes' }),
    );

    expect(card('Runners, Shoes, white')).toBeTruthy();
    expect(card('Tee, Top, white')).toBeNull();
  });

  it('selecting the same category again clears the filter', async () => {
    const app = await appWith({ name: 'Tee' }, { name: 'Runners', category: 'shoes' });
    await renderWithApp(<ClosetList onAdd={jest.fn()} onOpen={jest.fn()} />, app);
    await openFilters();
    const shoes = () =>
      within(screen.getByLabelText('Filter by category')).getByRole('button', { name: 'Shoes' });

    await fireEvent.press(shoes());
    await fireEvent.press(shoes());

    expect(card('Tee, Top, white')).toBeTruthy();
    expect(card('Runners, Shoes, white')).toBeTruthy();
  });

  it('Search offline: with no network, searching by a tag lists the matching items', async () => {
    const offline = jest.fn(() => Promise.reject(new Error('Network request failed')));
    const original = globalThis.fetch;
    globalThis.fetch = offline as unknown as typeof fetch;
    try {
      const app = await appWith(
        { name: 'Tee', tagsText: 'cozy' },
        { name: 'Jeans', category: 'bottom' },
      );
      await renderWithApp(<ClosetList onAdd={jest.fn()} onOpen={jest.fn()} />, app);

      await fireEvent.changeText(screen.getByLabelText('Search closet'), 'cozy');

      expect(card('Tee, Top, white')).toBeTruthy();
      expect(card('Jeans, Bottom, white')).toBeNull();
      expect(offline).not.toHaveBeenCalled();
    } finally {
      globalThis.fetch = original;
    }
  });

  it('searches by name and by brand', async () => {
    const app = await appWith(
      { name: 'Tee', brand: 'Acme' },
      { name: 'Jeans', category: 'bottom' },
    );
    await renderWithApp(<ClosetList onAdd={jest.fn()} onOpen={jest.fn()} />, app);

    await fireEvent.changeText(screen.getByLabelText('Search closet'), 'acme');
    expect(card('Tee, Top, white')).toBeTruthy();
    expect(card('Jeans, Bottom, white')).toBeNull();

    await fireEvent.changeText(screen.getByLabelText('Search closet'), 'jea');
    expect(card('Jeans, Bottom, white')).toBeTruthy();
  });

  it('says so when nothing matches', async () => {
    const app = await appWith({ name: 'Tee' });
    await renderWithApp(<ClosetList onAdd={jest.fn()} onOpen={jest.fn()} />, app);

    await fireEvent.changeText(screen.getByLabelText('Search closet'), 'zzz');

    expect(screen.getByText('No items match.')).toBeTruthy();
  });

  it('filters by color, season and formality', async () => {
    const app = await appWith(
      { name: 'Navy coat', color: 'navy', seasons: ['winter'], formality: 'formal' },
      { name: 'Red tee', color: 'red', seasons: ['summer'], formality: 'casual' },
    );
    await renderWithApp(<ClosetList onAdd={jest.fn()} onOpen={jest.fn()} />, app);
    await openFilters();
    const inGroup = (group: string, name: string) =>
      within(screen.getByLabelText(group)).getByRole('button', { name });

    await fireEvent.press(inGroup('Filter by color', 'Navy'));
    expect(card('Navy coat, Top, navy')).toBeTruthy();
    expect(card('Red tee, Top, red')).toBeNull();
    await fireEvent.press(inGroup('Filter by color', 'Navy'));

    await fireEvent.press(inGroup('Filter by season', 'Summer'));
    expect(card('Red tee, Top, red')).toBeTruthy();
    expect(card('Navy coat, Top, navy')).toBeNull();
    await fireEvent.press(inGroup('Filter by season', 'Summer'));

    await fireEvent.press(inGroup('Filter by formality', 'Formal'));
    expect(card('Navy coat, Top, navy')).toBeTruthy();
    expect(card('Red tee, Top, red')).toBeNull();
  });

  it('shows the 300 px thumbnail in the list, never the full photo', async () => {
    const app = await appWith({
      name: 'Tee',
      photoPath: 'file:///photos/tee.jpg',
      thumbnailPath: 'file:///photos/tee-thumb.jpg',
    });
    const [item] = app.closet.getState().items;
    await renderWithApp(<ClosetList onAdd={jest.fn()} onOpen={jest.fn()} />, app);

    const thumbnail = screen.getByTestId(`thumbnail-${item.id}`);
    expect(thumbnail.props.source).toEqual({ uri: 'file:///photos/tee-thumb.jpg' });
  });

  it('an item with no photo gets a placeholder instead of a thumbnail', async () => {
    const app = await appWith({ name: 'Tee' });
    const [item] = app.closet.getState().items;
    await renderWithApp(<ClosetList onAdd={jest.fn()} onOpen={jest.fn()} />, app);

    expect(screen.queryByTestId(`thumbnail-${item.id}`)).toBeNull();
  });
});

describe('Damaged and retired are distinct (closet list)', () => {
  async function renderClosetWithStatuses() {
    const app = await appWith(
      { name: 'Tee' },
      { name: 'Torn shirt', status: 'damaged' },
      { name: 'Old coat', category: 'outerwear', status: 'retired' },
      { name: 'Wash me', status: 'in_laundry' },
    );
    await renderWithApp(<ClosetList onAdd={jest.fn()} onOpen={jest.fn()} />, app);
    return app;
  }
  const status = (name: string) =>
    within(screen.getByLabelText('Filter by status')).getByRole('button', { name });

  it('Mark damaged: it stays in the default list and its status is written out', async () => {
    await renderClosetWithStatuses();

    expect(card('Torn shirt, Top, white, Damaged')).toBeTruthy();
    const torn = screen.getByRole('button', { name: 'Torn shirt, Top, white, Damaged' });
    expect(within(torn).getByText('Damaged')).toBeTruthy();
  });

  it('Mark damaged: it appears under the damaged filter', async () => {
    await renderClosetWithStatuses();

    await openFilters();
    await fireEvent.press(status('Damaged'));

    expect(card('Torn shirt, Top, white, Damaged')).toBeTruthy();
    expect(card('Tee, Top, white')).toBeNull();
  });

  it('Mark retired: it is hidden from the default list', async () => {
    await renderClosetWithStatuses();

    expect(card('Old coat, Outerwear, white, Retired')).toBeNull();
    expect(card('Tee, Top, white')).toBeTruthy();
    expect(card('Wash me, Top, white, In laundry')).toBeTruthy();
  });

  it('Mark retired: it is shown under the retired filter', async () => {
    await renderClosetWithStatuses();

    await openFilters();
    await fireEvent.press(status('Retired'));

    expect(card('Old coat, Outerwear, white, Retired')).toBeTruthy();
    expect(card('Tee, Top, white')).toBeNull();
  });

  it('Repair: once changed back to active, the item leaves the damaged filter', async () => {
    const app = await renderClosetWithStatuses();
    await openFilters();
    await fireEvent.press(status('Damaged'));
    const damaged = app.closet.getState().items.find((item) => item.status === 'damaged');
    if (!damaged) throw new Error('setup failed');

    await act(async () => {
      await app.closet
        .getState()
        .saveItem(
          { ...EMPTY_ITEM_FORM, name: 'Torn shirt', category: 'top', color: 'white' },
          damaged.id,
        );
    });

    expect(card('Torn shirt, Top, white, Damaged')).toBeNull();
    await fireEvent.press(status('Damaged')); // back to the default list
    expect(card('Torn shirt, Top, white')).toBeTruthy();
  });
});

describe('Collapsible filters (closet list)', () => {
  const filtersButton = (name: string | RegExp = /^Filters/) =>
    screen.getByRole('button', { name });

  it('Filters collapsed by default: search, Filters and Add item show, the filter groups do not', async () => {
    const app = await appWith({ name: 'Tee' }, { name: 'Runners', category: 'shoes' });
    await renderWithApp(<ClosetList onAdd={jest.fn()} onOpen={jest.fn()} />, app);

    expect(screen.getByLabelText('Search closet')).toBeTruthy();
    expect(filtersButton('Filters')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add item' })).toBeTruthy();
    expect(screen.queryByLabelText('Filter by category')).toBeNull();
    expect(screen.queryByLabelText('Filter by season')).toBeNull();
    expect(card('Tee, Top, white')).toBeTruthy();
    expect(card('Runners, Shoes, white')).toBeTruthy();
  });

  it('opens and closes the filter groups, and tells screen readers which it is', async () => {
    await renderWithApp(<ClosetList onAdd={jest.fn()} onOpen={jest.fn()} />, await appWith());
    expect(filtersButton().props.accessibilityState).toMatchObject({ expanded: false });

    await fireEvent.press(filtersButton());
    expect(screen.getByLabelText('Filter by category')).toBeTruthy();
    expect(filtersButton().props.accessibilityState).toMatchObject({ expanded: true });

    await fireEvent.press(filtersButton());
    expect(screen.queryByLabelText('Filter by category')).toBeNull();
  });

  it('Active filter count: the button shows how many filters are active while collapsed', async () => {
    const app = await appWith(
      { name: 'Sandals', category: 'shoes', seasons: ['summer'] },
      { name: 'Tee' },
    );
    await renderWithApp(<ClosetList onAdd={jest.fn()} onOpen={jest.fn()} />, app);
    await openFilters();
    const choose = (group: string, name: string) =>
      fireEvent.press(within(screen.getByLabelText(group)).getByRole('button', { name }));

    await choose('Filter by category', 'Shoes');
    await choose('Filter by season', 'Summer');
    await fireEvent.press(filtersButton()); // collapse

    expect(screen.queryByLabelText('Filter by category')).toBeNull();
    expect(filtersButton('Filters (2)')).toBeTruthy();
    expect(card('Sandals, Shoes, white')).toBeTruthy();
    expect(card('Tee, Top, white')).toBeNull();
  });

  it('typing in the search does not change the filter count', async () => {
    await renderWithApp(<ClosetList onAdd={jest.fn()} onOpen={jest.fn()} />, await appWith());

    await fireEvent.changeText(screen.getByLabelText('Search closet'), 'tee');

    expect(filtersButton('Filters')).toBeTruthy();
  });

  it('Clear filters: removes every filter and shows the default closet list again', async () => {
    const app = await appWith(
      { name: 'Sandals', category: 'shoes' },
      { name: 'Tee' },
      { name: 'Old coat', category: 'outerwear', status: 'retired' },
    );
    await renderWithApp(<ClosetList onAdd={jest.fn()} onOpen={jest.fn()} />, app);
    await openFilters();
    await fireEvent.press(
      within(screen.getByLabelText('Filter by category')).getByRole('button', { name: 'Shoes' }),
    );
    await fireEvent.press(
      within(screen.getByLabelText('Filter by status')).getByRole('button', { name: 'Retired' }),
    );
    await fireEvent.changeText(screen.getByLabelText('Search closet'), 'old');
    expect(filtersButton('Filters (2)')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Clear filters' }));

    expect(filtersButton('Filters')).toBeTruthy(); // no count: none active
    expect(screen.getByLabelText('Search closet').props.value).toBe('');
    expect(card('Sandals, Shoes, white')).toBeTruthy();
    expect(card('Tee, Top, white')).toBeTruthy();
    expect(card('Old coat, Outerwear, white, Retired')).toBeNull(); // retired is hidden by default
  });

  it('Add item stays reachable beside the filters and opens the form', async () => {
    const onAdd = jest.fn();
    await renderWithApp(<ClosetList onAdd={onAdd} onOpen={jest.fn()} />, await appWith());

    await fireEvent.press(screen.getByRole('button', { name: 'Add item' }));

    expect(onAdd).toHaveBeenCalledTimes(1);
  });
});

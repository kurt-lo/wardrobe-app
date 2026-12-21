import { fireEvent, screen, within, waitFor } from '@testing-library/react-native';

import SettingsScreen from '@/app/settings';
import { ClosetList } from '@/components/closet-list';
import { ExportReminder } from '@/components/export-reminder';

import { renderWithApp } from '../helpers/render-app';
import { createTestApp } from '../helpers/test-app';

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));

async function appWithItems(count: number) {
  const app = await createTestApp();
  for (let i = 0; i < count; i += 1) {
    await app.repositories.items.create({ name: `Item ${i}`, category: 'top', color: 'white' });
  }
  await app.closet.getState().load();
  return app;
}

describe('Export on the settings screen', () => {
  it('Export: tapping Export creates the archive and opens the share sheet', async () => {
    const app = await appWithItems(2);
    await renderWithApp(<SettingsScreen />, app);

    await press('Export');

    await waitFor(() => expect(screen.getByText('Export ready with 0 photos.')).toBeTruthy());
    expect(app.exportPlatform.share).toHaveBeenCalledTimes(1);
  });

  it('says there is no cloud backup and that the AI key is not exported', async () => {
    await renderWithApp(<SettingsScreen />, await createTestApp());
    expect(screen.getByText(/no cloud backup/)).toBeTruthy();
    expect(screen.getByText(/never includes your AI key/)).toBeTruthy();
  });

  it('reports a failed export', async () => {
    const app = await createTestApp(undefined, { exportPlatform: { sharing: 'unavailable' } });
    await renderWithApp(<SettingsScreen />, app);

    await press('Export');

    await waitFor(() => expect(screen.getByText(/cannot share files/)).toBeTruthy());
  });

  it('Settings: there is no import option', async () => {
    await renderWithApp(<SettingsScreen />, await createTestApp());

    expect(screen.queryByText(/import/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /import|restore/i })).toBeNull();
    expect(screen.queryByLabelText(/import|restore/i)).toBeNull();
  });
});

describe('Export reminder banner', () => {
  it('Reminder due: shows the reminder with an Export now button', async () => {
    const onExport = jest.fn();
    await renderWithApp(<ExportReminder onExport={onExport} />, await appWithItems(10));

    await waitFor(() => expect(screen.getByText(/never been exported/)).toBeTruthy());
    await press('Export now');
    expect(onExport).toHaveBeenCalledTimes(1);
  });

  it('No changes: shows nothing when no reminder is due', async () => {
    await renderWithApp(<ExportReminder onExport={jest.fn()} />, await appWithItems(3));
    expect(screen.queryByRole('button', { name: 'Dismiss reminder' })).toBeNull();
    expect(screen.queryByText(/exported/)).toBeNull();
  });

  it('Dismissed: tapping Dismiss hides the reminder', async () => {
    const app = await appWithItems(10);
    await renderWithApp(<ExportReminder onExport={jest.fn()} />, app);
    await waitFor(() => expect(screen.getByText(/never been exported/)).toBeTruthy());

    await press('Dismiss reminder');

    expect(screen.queryByText(/never been exported/)).toBeNull();
    expect(await app.repositories.settings.get('export_reminder_dismissed_at')).not.toBeNull();
  });
});

describe('Compact export reminder (closet list)', () => {
  const closet = (app: Awaited<ReturnType<typeof appWithItems>>) =>
    renderWithApp(
      <ClosetList
        banner={<ExportReminder onExport={jest.fn()} />}
        onAdd={jest.fn()}
        onOpen={jest.fn()}
      />,
      app,
    );

  it('Reminder with a long closet: one banner with Export and Dismiss, and the list starts below it', async () => {
    await closet(await appWithItems(40));
    await waitFor(() => expect(screen.getByText(/never been exported/)).toBeTruthy());

    const list = screen.getByTestId('closet-list');
    // The banner is part of the list, so it scrolls away with it instead of staying pinned.
    expect(within(list).getByText(/never been exported/)).toBeTruthy();
    expect(screen.getByText(/never been exported/).parent?.props.accessibilityRole).toBe('alert');
    expect(within(list).getByRole('button', { name: 'Export now' })).toBeTruthy();
    expect(within(list).getByRole('button', { name: 'Dismiss reminder' })).toBeTruthy();
    expect(within(list).getByRole('button', { name: 'Item 0, Top, white' })).toBeTruthy();
  });

  it('Dismiss from the banner: it disappears and the dismissal is stored for 7 days', async () => {
    const app = await appWithItems(10);
    await closet(app);
    await waitFor(() => expect(screen.getByText(/never been exported/)).toBeTruthy());

    await press('Dismiss reminder');

    expect(screen.queryByText(/never been exported/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Add item' })).toBeTruthy();
    expect(await app.repositories.settings.get('export_reminder_dismissed_at')).not.toBeNull();
  });

  it('shows no banner when no reminder is due', async () => {
    await closet(await appWithItems(3));
    expect(screen.queryByText(/exported/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Dismiss reminder' })).toBeNull();
  });
});

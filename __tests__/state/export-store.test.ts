import { describeExportResult, EXPORT_FAILED_MESSAGE } from '@/state/export-store';

import { createTestApp, TEST_NOW } from '../helpers/test-app';

const daysBefore = (days: number) => new Date(TEST_NOW.getTime() - days * 86_400_000);

async function appWithItems(count: number, options = {}) {
  const app = await createTestApp(undefined, options);
  for (let i = 0; i < count; i += 1) {
    await app.repositories.items.create({ name: `Item ${i}`, category: 'top', color: 'white' });
  }
  await app.closet.getState().load();
  return app;
}

describe('Export reminders (store)', () => {
  it('Reminder due: with 10 items and no export yet, a reminder is shown', async () => {
    const app = await appWithItems(10);
    await app.exporter.getState().refresh();
    expect(app.exporter.getState().reminder).toBe(
      'Your closet has 10 items and has never been exported. There is no cloud backup, so export a copy to keep it safe.',
    );
  });

  it('shows no reminder for a small closet that was never exported', async () => {
    const app = await appWithItems(9);
    await app.exporter.getState().refresh();
    expect(app.exporter.getState().reminder).toBeNull();
  });

  it('Reminder due: the last export was 45 days ago and data has changed since', async () => {
    const app = await appWithItems(1);
    await app.repositories.settings.set('last_export_at', daysBefore(45).toISOString());
    await app.repositories.items.create({ name: 'New', category: 'top', color: 'red' });

    await app.exporter.getState().refresh();

    expect(app.exporter.getState().reminder).toContain('last export 45 days ago');
  });

  it('No changes: nothing changed since the last export, so no reminder', async () => {
    const app = await appWithItems(12);
    await app.repositories.settings.set('last_export_at', daysBefore(45).toISOString());
    await app.repositories.settings.set('data_changed_at', daysBefore(50).toISOString());

    await app.exporter.getState().refresh();

    expect(app.exporter.getState().reminder).toBeNull();
  });

  it('Dismissed: the reminder goes away and does not come back for 7 days', async () => {
    const app = await appWithItems(10);
    await app.exporter.getState().refresh();
    expect(app.exporter.getState().reminder).not.toBeNull();

    await app.exporter.getState().dismiss();
    expect(app.exporter.getState().reminder).toBeNull();

    app.clock.now = daysBefore(-6);
    await app.exporter.getState().refresh();
    expect(app.exporter.getState().reminder).toBeNull();

    app.clock.now = daysBefore(-8);
    await app.exporter.getState().refresh();
    expect(app.exporter.getState().reminder).not.toBeNull();
  });

  it('shows no reminder when the settings cannot be read', async () => {
    const app = await appWithItems(10);
    jest.spyOn(app.repositories.settings, 'get').mockRejectedValue(new Error('locked'));
    await app.exporter.getState().refresh();
    expect(app.exporter.getState().reminder).toBeNull();
  });

  it('No changes: an export clears the reminder and starts the 30 days again', async () => {
    const app = await appWithItems(10, { exportPlatform: {} });
    await app.exporter.getState().refresh();
    expect(app.exporter.getState().reminder).not.toBeNull();

    await app.exporter.getState().exportNow();

    expect(app.exporter.getState().reminder).toBeNull();
    app.clock.now = daysBefore(-29);
    await app.repositories.items.create({ name: 'Later', category: 'top', color: 'red' });
    await app.exporter.getState().refresh();
    expect(app.exporter.getState().reminder).toBeNull(); // changed, but under 30 days

    app.clock.now = daysBefore(-31);
    await app.exporter.getState().refresh();
    expect(app.exporter.getState().reminder).toContain('last export 31 days ago');
  });
});

describe('Manual export (store)', () => {
  it('Export: exports, reports the result and shows nothing while idle', async () => {
    const app = await appWithItems(2);
    expect(app.exporter.getState().status).toBe('idle');

    const running = app.exporter.getState().exportNow();
    expect(app.exporter.getState().status).toBe('exporting');
    await running;

    expect(app.exporter.getState().status).toBe('idle');
    expect(app.exporter.getState().message).toBe('Export ready with 0 photos.');
    expect(app.exportPlatform.share).toHaveBeenCalledTimes(1);
  });

  it('ignores a second tap while an export is running', async () => {
    const app = await appWithItems(1);
    const first = app.exporter.getState().exportNow();
    const second = app.exporter.getState().exportNow();
    await Promise.all([first, second]);
    expect(app.exportPlatform.createArchive).toHaveBeenCalledTimes(1);
  });

  it('tells the user when it failed', async () => {
    const app = await appWithItems(1);
    app.exportPlatform.share.mockRejectedValue(new Error('no'));
    await app.exporter.getState().exportNow();
    expect(app.exporter.getState().message).toBe(EXPORT_FAILED_MESSAGE);
  });

  it('describes each result in words', () => {
    expect(describeExportResult({ status: 'shared', photoCount: 1, missingPhotos: 0 })).toBe(
      'Export ready with 1 photo.',
    );
    expect(describeExportResult({ status: 'shared', photoCount: 4, missingPhotos: 1 })).toBe(
      'Export ready with 4 photos. 1 photo was missing and left out.',
    );
    expect(describeExportResult({ status: 'shared', photoCount: 4, missingPhotos: 3 })).toBe(
      'Export ready with 4 photos. 3 photos were missing and left out.',
    );
    expect(describeExportResult({ status: 'unavailable' })).toContain('cannot share');
  });
});

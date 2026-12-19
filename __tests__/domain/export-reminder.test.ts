import {
  describeReminder,
  REMINDER_AFTER_DAYS,
  REMINDER_MIN_ITEMS,
  REMINDER_SNOOZE_DAYS,
  shouldShowReminder,
  type ReminderState,
} from '@/domain/export-reminder';

const NOW = new Date('2026-06-15T12:00:00.000Z');
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86_400_000).toISOString();

const base: ReminderState = {
  lastExportAt: null,
  dataChangedAt: null,
  dismissedAt: null,
  itemCount: 0,
};
const show = (state: Partial<ReminderState>) => shouldShowReminder({ ...base, ...state }, NOW);

describe('Export reminders (rules)', () => {
  it('uses 30 days, 10 items and a 7 day pause', () => {
    expect(REMINDER_AFTER_DAYS).toBe(30);
    expect(REMINDER_MIN_ITEMS).toBe(10);
    expect(REMINDER_SNOOZE_DAYS).toBe(7);
  });

  it('Reminder due: the last export was 45 days ago and data has changed since', () => {
    expect(show({ lastExportAt: daysAgo(45), dataChangedAt: daysAgo(2) })).toBe(true);
  });

  it('No changes: nothing changed since the last export, so no reminder', () => {
    expect(show({ lastExportAt: daysAgo(45), dataChangedAt: daysAgo(60) })).toBe(false);
    expect(show({ lastExportAt: daysAgo(45), dataChangedAt: null })).toBe(false);
  });

  it('is not due when the last export was 30 days ago or less, even with changes', () => {
    expect(show({ lastExportAt: daysAgo(10), dataChangedAt: daysAgo(1) })).toBe(false);
    expect(show({ lastExportAt: daysAgo(30), dataChangedAt: daysAgo(1) })).toBe(false);
  });

  it('is due once the last export was more than 30 days ago', () => {
    const justOver = new Date(NOW.getTime() - (30 * 86_400_000 + 60_000)).toISOString();
    expect(show({ lastExportAt: justOver, dataChangedAt: daysAgo(1) })).toBe(true);
  });

  it('Reminder due: never exported with at least 10 items', () => {
    expect(show({ lastExportAt: null, itemCount: 10 })).toBe(true);
    expect(show({ lastExportAt: null, itemCount: 250 })).toBe(true);
  });

  it('is not due when never exported with fewer than 10 items', () => {
    expect(show({ lastExportAt: null, itemCount: 9 })).toBe(false);
    expect(show({ lastExportAt: null, itemCount: 0 })).toBe(false);
  });

  it('does not count the item total once there has been an export', () => {
    expect(show({ lastExportAt: daysAgo(5), itemCount: 500 })).toBe(false);
  });

  it('Dismissed: stays hidden for 7 days after the user dismisses it', () => {
    const due = { lastExportAt: daysAgo(45), dataChangedAt: daysAgo(2) };
    expect(show({ ...due, dismissedAt: daysAgo(0) })).toBe(false);
    expect(show({ ...due, dismissedAt: daysAgo(3) })).toBe(false);
    expect(show({ ...due, dismissedAt: daysAgo(6.9) })).toBe(false);
  });

  it('Dismissed: comes back after 7 days if it is still due', () => {
    const due = { lastExportAt: daysAgo(45), dataChangedAt: daysAgo(2) };
    expect(show({ ...due, dismissedAt: daysAgo(7) })).toBe(true);
    expect(show({ ...due, dismissedAt: daysAgo(20) })).toBe(true);
  });

  it('Dismissed: also applies to the first-export reminder', () => {
    expect(show({ itemCount: 12, dismissedAt: daysAgo(1) })).toBe(false);
    expect(show({ itemCount: 12, dismissedAt: daysAgo(8) })).toBe(true);
  });

  it('treats dates that cannot be read as missing', () => {
    expect(show({ lastExportAt: 'garbage', itemCount: 3 })).toBe(false);
    expect(show({ lastExportAt: null, itemCount: 12, dismissedAt: 'garbage' })).toBe(true);
    expect(show({ lastExportAt: daysAgo(45), dataChangedAt: 'garbage' })).toBe(false);
  });
});

describe('Export reminders (text)', () => {
  it('says how long ago the last export was, and why exporting matters', () => {
    expect(describeReminder({ ...base, lastExportAt: daysAgo(45), itemCount: 40 }, NOW)).toBe(
      'Your closet has changed since your last export 45 days ago. There is no cloud backup, so export a copy to keep it safe.',
    );
  });

  it('says there has never been an export, with the number of items', () => {
    expect(describeReminder({ ...base, itemCount: 12 }, NOW)).toBe(
      'Your closet has 12 items and has never been exported. There is no cloud backup, so export a copy to keep it safe.',
    );
  });
});

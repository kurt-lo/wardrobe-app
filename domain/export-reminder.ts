/** Remind once the last export is older than this and data has changed since. */
export const REMINDER_AFTER_DAYS = 30;
/** With no export yet, remind once the closet has at least this many items. */
export const REMINDER_MIN_ITEMS = 10;
/** After the user dismisses the reminder it stays away this long. */
export const REMINDER_SNOOZE_DAYS = 7;

/** Setting keys that hold export bookkeeping. They are not part of an export. */
export const LAST_EXPORT_KEY = 'last_export_at';
export const DATA_CHANGED_KEY = 'data_changed_at';
export const REMINDER_DISMISSED_KEY = 'export_reminder_dismissed_at';
export const EXPORT_BOOKKEEPING_KEYS: readonly string[] = [
  LAST_EXPORT_KEY,
  DATA_CHANGED_KEY,
  REMINDER_DISMISSED_KEY,
];

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** All dates are ISO 8601 text, or null when it never happened. */
export interface ReminderState {
  lastExportAt: string | null;
  /** When an item, outfit or rating last changed. */
  dataChangedAt: string | null;
  dismissedAt: string | null;
  itemCount: number;
}

/** Milliseconds since an ISO date, or null when it is missing or cannot be read. */
function elapsedMs(iso: string | null, now: Date): number | null {
  if (iso === null) return null;
  const time = Date.parse(iso);
  return Number.isNaN(time) ? null : now.getTime() - time;
}

/**
 * True when the in-app reminder to export should be shown: the data changed since an export that
 * is over 30 days old, or there has never been an export and the closet has 10 or more items. A
 * dismissal hides it for 7 days. This is only an in-app banner; no system notification is sent.
 */
export function shouldShowReminder(state: ReminderState, now: Date): boolean {
  const sinceDismissed = elapsedMs(state.dismissedAt, now);
  if (sinceDismissed !== null && sinceDismissed < REMINDER_SNOOZE_DAYS * MS_PER_DAY) return false;

  if (state.lastExportAt === null) return state.itemCount >= REMINDER_MIN_ITEMS;

  const sinceExport = elapsedMs(state.lastExportAt, now);
  if (sinceExport === null || sinceExport <= REMINDER_AFTER_DAYS * MS_PER_DAY) return false;

  const exported = Date.parse(state.lastExportAt);
  const changed = state.dataChangedAt === null ? Number.NaN : Date.parse(state.dataChangedAt);
  return changed > exported;
}

/** The text of the reminder banner. There is no cloud backup, so it says why exporting matters. */
export function describeReminder(state: ReminderState, now: Date): string {
  const why = 'There is no cloud backup, so export a copy to keep it safe.';
  const elapsed = elapsedMs(state.lastExportAt, now);
  if (elapsed === null) {
    return `Your closet has ${state.itemCount} items and has never been exported. ${why}`;
  }
  const days = Math.floor(elapsed / MS_PER_DAY);
  return `Your closet has changed since your last export ${days} days ago. ${why}`;
}

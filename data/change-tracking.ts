import type { Database } from './database';

/** A write to the data an export contains: closet items, saved outfits and ratings. */
const USER_DATA_WRITE =
  /^\s*(?:INSERT(?:\s+OR\s+\w+)?\s+INTO|REPLACE\s+INTO|UPDATE|DELETE\s+FROM)\s+"?(?:items|outfits|outfit_items|ratings)"?(?![\w])/i;

/**
 * Wraps a database so `onChange` runs after every statement that changed an item, outfit or rating.
 * It sits at the database, not in each repository, so a new repository method cannot forget it.
 * Settings, caches and AI usage are not export data and do not count. `onChange` runs after the
 * write, inside the same transaction when there is one.
 */
export function trackChanges(db: Database, onChange: () => void | Promise<void>): Database {
  return {
    ...db,
    async run(sql, params) {
      const result = await db.run(sql, params);
      if (result.changes > 0 && USER_DATA_WRITE.test(sql)) await onChange();
      return result;
    },
  };
}

export type SqlValue = string | number | null;

/** The slice of SQLite the repositories need. Implemented by expo-sqlite in the app. */
export interface Database {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: SqlValue[]): Promise<{ changes: number }>;
  all<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
  first<T>(sql: string, params?: SqlValue[]): Promise<T | null>;
  /** Runs `task` in a transaction; rolls back and rethrows if it throws. */
  transaction<T>(task: () => Promise<T>): Promise<T>;
}

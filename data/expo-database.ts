import * as SQLite from 'expo-sqlite';

import type { Database, SqlValue } from './database';

export const DATABASE_NAME = 'wardrobe.db';

export async function openExpoDatabase(name: string = DATABASE_NAME): Promise<Database> {
  const native = await SQLite.openDatabaseAsync(name);
  await native.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  return {
    exec: (sql) => native.execAsync(sql),
    async run(sql, params: SqlValue[] = []) {
      const { changes } = await native.runAsync(sql, params);
      return { changes };
    },
    all: <T>(sql: string, params: SqlValue[] = []) => native.getAllAsync<T>(sql, params),
    first: <T>(sql: string, params: SqlValue[] = []) => native.getFirstAsync<T>(sql, params),
    async transaction<T>(task: () => Promise<T>): Promise<T> {
      let result!: T;
      await native.withTransactionAsync(async () => {
        result = await task();
      });
      return result;
    },
  };
}

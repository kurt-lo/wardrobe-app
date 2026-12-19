import type {
  Category,
  Formality,
  Item,
  ItemStatus,
  Season,
  WeatherTag,
} from '@/domain/closet-types';

import type { SqlValue } from './database';
import { parseJsonArray, type RepositoryContext } from './repository-context';

interface ItemRow {
  id: string;
  user_id: string;
  name: string;
  category: Category;
  color: string;
  seasons: string;
  tags: string;
  weather_tags: string;
  brand: string | null;
  size: string | null;
  formality: Formality | null;
  status: ItemStatus;
  notes: string | null;
  photo_path: string | null;
  thumbnail_path: string | null;
  last_worn_on: string | null;
  created_at: string;
  updated_at: string;
}

export interface NewItem {
  name: string;
  category: Category;
  color: string;
  seasons?: Season[];
  tags?: string[];
  weatherTags?: WeatherTag[];
  brand?: string | null;
  size?: string | null;
  formality?: Formality | null;
  status?: ItemStatus;
  notes?: string | null;
  photoPath?: string | null;
  thumbnailPath?: string | null;
}

export type ItemPatch = Partial<NewItem> & { lastWornOn?: string | null };

function toItem(row: ItemRow): Item {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    category: row.category,
    color: row.color,
    seasons: parseJsonArray<Season>(row.seasons),
    tags: parseJsonArray<string>(row.tags),
    weatherTags: parseJsonArray<WeatherTag>(row.weather_tags),
    brand: row.brand,
    size: row.size,
    formality: row.formality,
    status: row.status,
    notes: row.notes,
    photoPath: row.photo_path,
    thumbnailPath: row.thumbnail_path,
    lastWornOn: row.last_worn_on,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class ItemRepository {
  constructor(private readonly ctx: RepositoryContext) {}

  async create(input: NewItem): Promise<Item> {
    const id = this.ctx.newId();
    const now = this.ctx.now();
    await this.ctx.db.run(
      `INSERT INTO items (id, user_id, name, category, color, seasons, tags, weather_tags, brand,
         size, formality, status, notes, photo_path, thumbnail_path, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        this.ctx.userId,
        input.name,
        input.category,
        input.color,
        JSON.stringify(input.seasons ?? []),
        JSON.stringify(input.tags ?? []),
        JSON.stringify(input.weatherTags ?? []),
        input.brand ?? null,
        input.size ?? null,
        input.formality ?? null,
        input.status ?? 'active',
        input.notes ?? null,
        input.photoPath ?? null,
        input.thumbnailPath ?? null,
        now,
        now,
      ],
    );
    return (await this.get(id)) as Item;
  }

  async get(id: string): Promise<Item | null> {
    const row = await this.ctx.db.first<ItemRow>(
      'SELECT * FROM items WHERE id = ? AND user_id = ?',
      [id, this.ctx.userId],
    );
    return row ? toItem(row) : null;
  }

  async list(): Promise<Item[]> {
    const rows = await this.ctx.db.all<ItemRow>(
      'SELECT * FROM items WHERE user_id = ? ORDER BY created_at, id',
      [this.ctx.userId],
    );
    return rows.map(toItem);
  }

  /** Updates only the fields present in `patch`. Returns null if the item does not exist. */
  async update(id: string, patch: ItemPatch): Promise<Item | null> {
    const columns: [string, SqlValue][] = [];
    const set = (column: string, value: SqlValue) => columns.push([column, value]);

    if (patch.name !== undefined) set('name', patch.name);
    if (patch.category !== undefined) set('category', patch.category);
    if (patch.color !== undefined) set('color', patch.color);
    if (patch.seasons !== undefined) set('seasons', JSON.stringify(patch.seasons));
    if (patch.tags !== undefined) set('tags', JSON.stringify(patch.tags));
    if (patch.weatherTags !== undefined) set('weather_tags', JSON.stringify(patch.weatherTags));
    if (patch.brand !== undefined) set('brand', patch.brand);
    if (patch.size !== undefined) set('size', patch.size);
    if (patch.formality !== undefined) set('formality', patch.formality);
    if (patch.status !== undefined) set('status', patch.status);
    if (patch.notes !== undefined) set('notes', patch.notes);
    if (patch.photoPath !== undefined) set('photo_path', patch.photoPath);
    if (patch.thumbnailPath !== undefined) set('thumbnail_path', patch.thumbnailPath);
    if (patch.lastWornOn !== undefined) set('last_worn_on', patch.lastWornOn);
    set('updated_at', this.ctx.now());

    const { changes } = await this.ctx.db.run(
      `UPDATE items SET ${columns.map(([column]) => `${column} = ?`).join(', ')}
       WHERE id = ? AND user_id = ?`,
      [...columns.map(([, value]) => value), id, this.ctx.userId],
    );
    return changes === 0 ? null : this.get(id);
  }

  /** Returns false if the item did not exist. Outfit history keeps its snapshot of the item. */
  async delete(id: string): Promise<boolean> {
    const { changes } = await this.ctx.db.run('DELETE FROM items WHERE id = ? AND user_id = ?', [
      id,
      this.ctx.userId,
    ]);
    return changes > 0;
  }
}

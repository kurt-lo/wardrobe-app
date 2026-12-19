import type { Category, Outfit, OutfitItem } from '@/domain/closet-types';

import type { RepositoryContext } from './repository-context';

interface OutfitRow {
  id: string;
  user_id: string;
  occasion: string | null;
  is_favorite: number;
  created_at: string;
}

interface OutfitItemRow {
  item_id: string | null;
  item_name: string;
  item_category: Category;
  item_color: string;
}

export interface NewOutfit {
  occasion?: string | null;
  itemIds: string[];
}

function toOutfitItem(row: OutfitItemRow): OutfitItem {
  return {
    itemId: row.item_id,
    name: row.item_name,
    category: row.item_category,
    color: row.item_color,
  };
}

export class OutfitRepository {
  constructor(private readonly ctx: RepositoryContext) {}

  /**
   * Stores the outfit with a snapshot (name, category, color) of each item, so the outfit still
   * displays after an item is deleted. Throws if any item id does not exist.
   */
  async create(input: NewOutfit): Promise<Outfit> {
    const { db, userId } = this.ctx;
    const id = this.ctx.newId();

    await db.transaction(async () => {
      await db.run(
        'INSERT INTO outfits (id, user_id, occasion, is_favorite, created_at) VALUES (?, ?, ?, 0, ?)',
        [id, userId, input.occasion ?? null, this.ctx.now()],
      );
      for (const [position, itemId] of input.itemIds.entries()) {
        const item = await db.first<{ name: string; category: Category; color: string }>(
          'SELECT name, category, color FROM items WHERE id = ? AND user_id = ?',
          [itemId, userId],
        );
        if (!item) throw new Error(`Cannot create outfit: item ${itemId} does not exist`);
        await db.run(
          `INSERT INTO outfit_items (id, user_id, outfit_id, item_id, position, item_name,
             item_category, item_color) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [this.ctx.newId(), userId, id, itemId, position, item.name, item.category, item.color],
        );
      }
    });
    return (await this.get(id)) as Outfit;
  }

  async get(id: string): Promise<Outfit | null> {
    const row = await this.ctx.db.first<OutfitRow>(
      'SELECT * FROM outfits WHERE id = ? AND user_id = ?',
      [id, this.ctx.userId],
    );
    return row ? this.hydrate(row) : null;
  }

  /** The stored outfits with these ids, in no particular order. Unknown ids are skipped. */
  async getMany(ids: readonly string[]): Promise<Outfit[]> {
    const found = await Promise.all(ids.map((id) => this.get(id)));
    return found.filter((outfit): outfit is Outfit => outfit !== null);
  }

  /**
   * The newest stored outfit made of exactly these items, or null. Lets repeated actions on the
   * same suggestion (favorite, then worn) share one stored outfit.
   */
  async findByItemIds(itemIds: readonly string[]): Promise<Outfit | null> {
    if (itemIds.length === 0) return null;
    const placeholders = itemIds.map(() => '?').join(', ');
    const row = await this.ctx.db.first<OutfitRow>(
      `SELECT o.* FROM outfits o
       WHERE o.user_id = ?
         AND (SELECT COUNT(*) FROM outfit_items WHERE outfit_id = o.id) = ?
         AND (SELECT COUNT(*) FROM outfit_items WHERE outfit_id = o.id
                AND item_id IN (${placeholders})) = ?
       ORDER BY o.created_at DESC, o.id DESC LIMIT 1`,
      [this.ctx.userId, itemIds.length, ...itemIds, itemIds.length],
    );
    return row ? this.hydrate(row) : null;
  }

  /** Newest first. */
  async list(options: { favoritesOnly?: boolean } = {}): Promise<Outfit[]> {
    const rows = await this.ctx.db.all<OutfitRow>(
      `SELECT * FROM outfits WHERE user_id = ? ${options.favoritesOnly ? 'AND is_favorite = 1' : ''}
       ORDER BY created_at DESC, id DESC`,
      [this.ctx.userId],
    );
    return Promise.all(rows.map((row) => this.hydrate(row)));
  }

  async setFavorite(id: string, isFavorite: boolean): Promise<Outfit | null> {
    const { changes } = await this.ctx.db.run(
      'UPDATE outfits SET is_favorite = ? WHERE id = ? AND user_id = ?',
      [isFavorite ? 1 : 0, id, this.ctx.userId],
    );
    return changes === 0 ? null : this.get(id);
  }

  async delete(id: string): Promise<boolean> {
    const { changes } = await this.ctx.db.run('DELETE FROM outfits WHERE id = ? AND user_id = ?', [
      id,
      this.ctx.userId,
    ]);
    return changes > 0;
  }

  private async hydrate(row: OutfitRow): Promise<Outfit> {
    const items = await this.ctx.db.all<OutfitItemRow>(
      'SELECT item_id, item_name, item_category, item_color FROM outfit_items WHERE outfit_id = ? ORDER BY position',
      [row.id],
    );
    return {
      id: row.id,
      userId: row.user_id,
      occasion: row.occasion,
      isFavorite: row.is_favorite === 1,
      createdAt: row.created_at,
      items: items.map(toOutfitItem),
    };
  }
}

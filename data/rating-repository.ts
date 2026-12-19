import type { Rating, RatingContext, RatingValue } from '@/domain/closet-types';

import { parseJsonArray, type RepositoryContext } from './repository-context';

interface RatingRow {
  id: string;
  user_id: string;
  outfit_id: string | null;
  value: RatingValue;
  item_ids: string;
  context: string;
  rated_on: string;
  created_at: string;
}

export interface NewRating {
  value: RatingValue;
  itemIds: string[];
  context: RatingContext;
  /** Local calendar date, YYYY-MM-DD. */
  ratedOn: string;
  outfitId?: string | null;
}

function toRating(row: RatingRow): Rating {
  return {
    id: row.id,
    userId: row.user_id,
    outfitId: row.outfit_id,
    value: row.value,
    itemIds: parseJsonArray<string>(row.item_ids),
    context: JSON.parse(row.context) as RatingContext,
    ratedOn: row.rated_on,
    createdAt: row.created_at,
  };
}

export class RatingRepository {
  constructor(private readonly ctx: RepositoryContext) {}

  async create(input: NewRating): Promise<Rating> {
    const id = this.ctx.newId();
    await this.ctx.db.run(
      `INSERT INTO ratings (id, user_id, outfit_id, value, item_ids, context, rated_on, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        this.ctx.userId,
        input.outfitId ?? null,
        input.value,
        JSON.stringify(input.itemIds),
        JSON.stringify(input.context),
        input.ratedOn,
        this.ctx.now(),
      ],
    );
    return (await this.get(id)) as Rating;
  }

  async get(id: string): Promise<Rating | null> {
    const row = await this.ctx.db.first<RatingRow>(
      'SELECT * FROM ratings WHERE id = ? AND user_id = ?',
      [id, this.ctx.userId],
    );
    return row ? toRating(row) : null;
  }

  /** Newest first. */
  async list(): Promise<Rating[]> {
    const rows = await this.ctx.db.all<RatingRow>(
      'SELECT * FROM ratings WHERE user_id = ? ORDER BY rated_on DESC, created_at DESC, id DESC',
      [this.ctx.userId],
    );
    return rows.map(toRating);
  }

  async delete(id: string): Promise<boolean> {
    const { changes } = await this.ctx.db.run('DELETE FROM ratings WHERE id = ? AND user_id = ?', [
      id,
      this.ctx.userId,
    ]);
    return changes > 0;
  }
}

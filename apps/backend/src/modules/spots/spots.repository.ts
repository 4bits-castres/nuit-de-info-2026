import { and, asc, count, eq, ilike, sql } from "drizzle-orm";
import type { Database } from "../../db/client.js";
import { spots } from "../../db/schema.js";
import type { NewSpot, Spot } from "../../db/schema.js";
import { escapeLikePattern } from "../../shared/validation.js";

export type SpotUpdate = Partial<
  Pick<
    NewSpot,
    | "lieu"
    | "nbBaigneurs"
    | "nbPraticantsActivitesNautiques"
    | "nbBateauxPeche"
    | "nbBateauxLoisir"
    | "nbBateauxVoile"
  >
>;

export interface SpotListOptions {
  search?: string;
  limit: number;
  offset: number;
}

export interface SpotListResult {
  items: Spot[];
  total: number;
}

export class SpotsRepository {
  constructor(private readonly db: Database) {}

  async list(options: SpotListOptions): Promise<SpotListResult> {
    const conditions = options.search
      ? [
          ilike(
            spots.lieu,
            `%${escapeLikePattern(options.search)}%`,
          ),
        ]
      : [];
    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [items, countRows] = await Promise.all([
      this.db
        .select()
        .from(spots)
        .where(where)
        .orderBy(asc(spots.lieu), asc(spots.id))
        .limit(options.limit)
        .offset(options.offset),
      this.db.select({ total: count() }).from(spots).where(where),
    ]);

    return {
      items,
      total: countRows[0]!.total,
    };
  }

  async findById(id: string): Promise<Spot | null> {
    const rows = await this.db
      .select()
      .from(spots)
      .where(eq(spots.id, id))
      .limit(1);

    return rows[0] ?? null;
  }

  /** Recherche insensible à la casse, alignée sur l'index unique. */
  async findByLieu(lieu: string): Promise<Spot | null> {
    const rows = await this.db
      .select()
      .from(spots)
      .where(sql`lower(${spots.lieu}) = lower(${lieu})`)
      .limit(1);

    return rows[0] ?? null;
  }

  async create(values: NewSpot): Promise<Spot> {
    const rows = await this.db.insert(spots).values(values).returning();
    return rows[0]!;
  }

  async update(id: string, values: SpotUpdate): Promise<Spot | null> {
    const rows = await this.db
      .update(spots)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(spots.id, id))
      .returning();

    return rows[0] ?? null;
  }

  async delete(id: string): Promise<boolean> {
    const rows = await this.db
      .delete(spots)
      .where(eq(spots.id, id))
      .returning({ id: spots.id });

    return rows.length > 0;
  }
}

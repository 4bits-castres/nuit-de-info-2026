import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  lte,
} from "drizzle-orm";
import type { Database } from "../../db/client.js";
import { prelevements, spots } from "../../db/schema.js";
import type {
  NewPrelevement,
  Prelevement,
  Spot,
} from "../../db/schema.js";
import { escapeLikePattern } from "../../shared/validation.js";

export interface PrelevementWithSpot extends Prelevement {
  spot: Spot;
}

export type PrelevementUpdate = Partial<
  Pick<
    NewPrelevement,
    | "ville"
    | "spotId"
    | "surfeur"
    | "datePrelevement"
    | "heureDebutBaignade"
    | "heureFinBaignade"
    | "dureeBaignade"
  >
>;

export interface PrelevementListFilters {
  ville?: string;
  surfeur?: string;
  spotId?: string;
  dateFrom?: string;
  dateTo?: string;
  limit: number;
  offset: number;
}

export interface PrelevementListResult {
  items: PrelevementWithSpot[];
  total: number;
}

function toWithSpot(row: {
  prelevement: Prelevement;
  spot: Spot;
}): PrelevementWithSpot {
  return { ...row.prelevement, spot: row.spot };
}

export class PrelevementsRepository {
  constructor(private readonly db: Database) {}

  async list(
    filters: PrelevementListFilters,
  ): Promise<PrelevementListResult> {
    const conditions = [];

    if (filters.ville !== undefined) {
      conditions.push(
        ilike(
          prelevements.ville,
          `%${escapeLikePattern(filters.ville)}%`,
        ),
      );
    }
    if (filters.surfeur !== undefined) {
      conditions.push(
        ilike(
          prelevements.surfeur,
          `%${escapeLikePattern(filters.surfeur)}%`,
        ),
      );
    }
    if (filters.spotId !== undefined) {
      conditions.push(eq(prelevements.spotId, filters.spotId));
    }
    if (filters.dateFrom !== undefined) {
      conditions.push(gte(prelevements.datePrelevement, filters.dateFrom));
    }
    if (filters.dateTo !== undefined) {
      conditions.push(lte(prelevements.datePrelevement, filters.dateTo));
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, countRows] = await Promise.all([
      this.db
        .select({ prelevement: prelevements, spot: spots })
        .from(prelevements)
        .innerJoin(spots, eq(prelevements.spotId, spots.id))
        .where(where)
        .orderBy(
          desc(prelevements.datePrelevement),
          desc(prelevements.heureDebutBaignade),
          desc(prelevements.createdAt),
          asc(prelevements.id),
        )
        .limit(filters.limit)
        .offset(filters.offset),
      this.db
        .select({ total: count() })
        .from(prelevements)
        .where(where),
    ]);

    return {
      items: rows.map(toWithSpot),
      total: countRows[0]!.total,
    };
  }

  async findById(id: string): Promise<PrelevementWithSpot | null> {
    const rows = await this.db
      .select({ prelevement: prelevements, spot: spots })
      .from(prelevements)
      .innerJoin(spots, eq(prelevements.spotId, spots.id))
      .where(eq(prelevements.id, id))
      .limit(1);

    const row = rows[0];
    return row ? toWithSpot(row) : null;
  }

  async create(values: NewPrelevement): Promise<Prelevement> {
    const rows = await this.db
      .insert(prelevements)
      .values(values)
      .returning();
    return rows[0]!;
  }

  async update(
    id: string,
    values: PrelevementUpdate,
  ): Promise<Prelevement | null> {
    const rows = await this.db
      .update(prelevements)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(prelevements.id, id))
      .returning();

    return rows[0] ?? null;
  }

  async delete(id: string): Promise<boolean> {
    const rows = await this.db
      .delete(prelevements)
      .where(eq(prelevements.id, id))
      .returning({ id: prelevements.id });

    return rows.length > 0;
  }
}

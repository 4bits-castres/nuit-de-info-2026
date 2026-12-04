import type { Spot } from "../../db/schema.js";
import { ConflictError, NotFoundError } from "../../shared/errors.js";
import {
  buildPaginationMeta,
  normalizeLabel,
  toOffset,
} from "../../shared/validation.js";
import type { PaginationMeta } from "../../shared/validation.js";
import type {
  CreateSpotInput,
  ListSpotsQuery,
  UpdateSpotInput,
} from "./spots.schema.js";
import { SpotsRepository } from "./spots.repository.js";
import type { SpotUpdate } from "./spots.repository.js";

export interface SpotListResponse {
  data: Spot[];
  meta: PaginationMeta;
}

export class SpotsService {
  constructor(private readonly repository: SpotsRepository) {}

  async list(query: ListSpotsQuery): Promise<SpotListResponse> {
    const { limit, offset } = toOffset(query);
    const { items, total } = await this.repository.list({
      limit,
      offset,
      search: query.search,
    });

    return {
      data: items,
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async getById(id: string): Promise<Spot> {
    const spot = await this.repository.findById(id);
    if (spot === null) {
      throw new NotFoundError("Spot introuvable");
    }
    return spot;
  }

  async create(input: CreateSpotInput): Promise<Spot> {
    const lieu = normalizeLabel(input.lieu);
    const existing = await this.repository.findByLieu(lieu);
    if (existing !== null) {
      throw new ConflictError("Un spot avec ce lieu existe déjà");
    }

    return this.repository.create({ ...input, lieu });
  }

  async update(id: string, input: UpdateSpotInput): Promise<Spot> {
    await this.getById(id);

    if (input.lieu !== undefined) {
      const existing = await this.repository.findByLieu(input.lieu);
      if (existing !== null && existing.id !== id) {
        throw new ConflictError("Un spot avec ce lieu existe déjà");
      }
    }

    const patch: SpotUpdate = { ...input };
    if (input.lieu !== undefined) {
      patch.lieu = normalizeLabel(input.lieu);
    }

    const updated = await this.repository.update(id, patch);
    if (updated === null) {
      throw new NotFoundError("Spot introuvable");
    }
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.getById(id);

    const deleted = await this.repository.delete(id);
    if (!deleted) {
      throw new NotFoundError("Spot introuvable");
    }
  }
}

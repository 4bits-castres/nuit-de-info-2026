import { BadRequestError, NotFoundError } from "../../shared/errors.js";
import {
  buildPaginationMeta,
  computeBathingDuration,
  normalizeLabel,
  toOffset,
} from "../../shared/validation.js";
import type { PaginationMeta } from "../../shared/validation.js";
import type { PrelevementWithSpot } from "./prelevements.repository.js";
import {
  PrelevementsRepository,
  type PrelevementUpdate,
} from "./prelevements.repository.js";
import type {
  CreatePrelevementInput,
  ListPrelevementsQuery,
  UpdatePrelevementInput,
} from "./prelevements.schema.js";
import { SpotsRepository } from "../spots/spots.repository.js";

const INVALID_TIME_RANGE =
  "L'heure de fin doit être strictement postérieure à l'heure de début";

export interface PrelevementListResponse {
  data: PrelevementWithSpot[];
  meta: PaginationMeta;
}

export class PrelevementsService {
  constructor(
    private readonly repository: PrelevementsRepository,
    private readonly spotsRepository: SpotsRepository,
  ) {}

  async list(
    query: ListPrelevementsQuery,
  ): Promise<PrelevementListResponse> {
    const { limit, offset } = toOffset(query);
    const { items, total } = await this.repository.list({
      limit,
      offset,
      ville: query.ville,
      surfeur: query.surfeur,
      spotId: query.spotId,
      dateFrom: query.dateFrom,
      dateTo: query.dateTo,
    });

    return {
      data: items,
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async getById(id: string): Promise<PrelevementWithSpot> {
    const prelevement = await this.repository.findById(id);
    if (prelevement === null) {
      throw new NotFoundError("Prélèvement introuvable");
    }
    return prelevement;
  }

  async create(
    input: CreatePrelevementInput,
  ): Promise<PrelevementWithSpot> {
    const spot = await this.spotsRepository.findById(input.spotId);
    if (spot === null) {
      throw new NotFoundError("Spot introuvable");
    }

    const dureeBaignade = computeBathingDuration(
      input.heureDebutBaignade,
      input.heureFinBaignade,
    );
    if (dureeBaignade === null) {
      throw new BadRequestError(INVALID_TIME_RANGE);
    }

    const created = await this.repository.create({
      ville: normalizeLabel(input.ville),
      spotId: input.spotId,
      surfeur: normalizeLabel(input.surfeur),
      datePrelevement: input.datePrelevement,
      heureDebutBaignade: input.heureDebutBaignade,
      heureFinBaignade: input.heureFinBaignade,
      dureeBaignade,
    });

    return { ...created, spot };
  }

  async update(
    id: string,
    input: UpdatePrelevementInput,
  ): Promise<PrelevementWithSpot> {
    const existing = await this.getById(id);

    let spot = existing.spot;
    if (input.spotId !== undefined && input.spotId !== existing.spotId) {
      const newSpot = await this.spotsRepository.findById(input.spotId);
      if (newSpot === null) {
        throw new NotFoundError("Spot introuvable");
      }
      spot = newSpot;
    }

    const heureDebut =
      input.heureDebutBaignade ?? existing.heureDebutBaignade;
    const heureFin = input.heureFinBaignade ?? existing.heureFinBaignade;
    const dureeBaignade = computeBathingDuration(heureDebut, heureFin);
    if (dureeBaignade === null) {
      throw new BadRequestError(INVALID_TIME_RANGE);
    }

    const patch: PrelevementUpdate = { dureeBaignade };
    if (input.ville !== undefined) {
      patch.ville = normalizeLabel(input.ville);
    }
    if (input.spotId !== undefined) {
      patch.spotId = input.spotId;
    }
    if (input.surfeur !== undefined) {
      patch.surfeur = normalizeLabel(input.surfeur);
    }
    if (input.datePrelevement !== undefined) {
      patch.datePrelevement = input.datePrelevement;
    }
    if (input.heureDebutBaignade !== undefined) {
      patch.heureDebutBaignade = input.heureDebutBaignade;
    }
    if (input.heureFinBaignade !== undefined) {
      patch.heureFinBaignade = input.heureFinBaignade;
    }

    const updated = await this.repository.update(id, patch);
    if (updated === null) {
      throw new NotFoundError("Prélèvement introuvable");
    }

    return { ...updated, spot };
  }

  async delete(id: string): Promise<void> {
    await this.getById(id);

    const deleted = await this.repository.delete(id);
    if (!deleted) {
      throw new NotFoundError("Prélèvement introuvable");
    }
  }
}

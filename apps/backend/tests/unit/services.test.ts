import { describe, expect, it, vi } from "vitest";
import type { Spot } from "../../src/db/schema.js";
import type { PrelevementWithSpot } from "../../src/modules/prelevements/prelevements.repository.js";
import {
  PrelevementsRepository,
} from "../../src/modules/prelevements/prelevements.repository.js";
import { PrelevementsService } from "../../src/modules/prelevements/prelevements.service.js";
import {
  SpotsRepository,
} from "../../src/modules/spots/spots.repository.js";
import { SpotsService } from "../../src/modules/spots/spots.service.js";
import { NotFoundError } from "../../src/shared/errors.js";

const SPOT: Spot = {
  id: "0f8fad5b-d9cb-469f-a165-70867728950e",
  lieu: "La Torche",
  nbBaigneurs: 0,
  nbPraticantsActivitesNautiques: 0,
  nbBateauxPeche: 0,
  nbBateauxLoisir: 0,
  nbBateauxVoile: 0,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
};

const PRELEVEMENT: PrelevementWithSpot = {
  id: "11111111-1111-4111-8111-111111111111",
  ville: "La Rochelle",
  spotId: SPOT.id,
  surfeur: "Alice",
  datePrelevement: "2026-01-15",
  heureDebutBaignade: "08:30:00",
  heureFinBaignade: "10:00:00",
  dureeBaignade: 90,
  createdAt: new Date("2026-01-15T00:00:00Z"),
  updatedAt: new Date("2026-01-15T00:00:00Z"),
  spot: SPOT,
};

describe("SpotsService (courses)", () => {
  it("retourne 404 si le spot disparaît pendant la mise à jour", async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue(SPOT),
      findByLieu: vi.fn().mockResolvedValue(null),
      update: vi.fn().mockResolvedValue(null),
    } as unknown as SpotsRepository;
    const service = new SpotsService(repository);

    await expect(
      service.update(SPOT.id, { nbBaigneurs: 3 }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("retourne 404 si le spot disparaît pendant la suppression", async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue(SPOT),
      delete: vi.fn().mockResolvedValue(false),
    } as unknown as SpotsRepository;
    const service = new SpotsService(repository);

    await expect(service.delete(SPOT.id)).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });
});

describe("PrelevementsService (courses)", () => {
  it("retourne 404 si le prélèvement disparaît pendant la mise à jour", async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue(PRELEVEMENT),
      update: vi.fn().mockResolvedValue(null),
    } as unknown as PrelevementsRepository;
    const spotsRepository = {} as SpotsRepository;
    const service = new PrelevementsService(repository, spotsRepository);

    await expect(
      service.update(PRELEVEMENT.id, { ville: "Biarritz" }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("retourne 404 si le prélèvement disparaît pendant la suppression", async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue(PRELEVEMENT),
      delete: vi.fn().mockResolvedValue(false),
    } as unknown as PrelevementsRepository;
    const spotsRepository = {} as SpotsRepository;
    const service = new PrelevementsService(repository, spotsRepository);

    await expect(service.delete(PRELEVEMENT.id)).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });
});

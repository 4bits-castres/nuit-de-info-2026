import type { Database } from "./db/client.js";
import { PrelevementsRepository } from "./modules/prelevements/prelevements.repository.js";
import { PrelevementsService } from "./modules/prelevements/prelevements.service.js";
import { SpotsRepository } from "./modules/spots/spots.repository.js";
import { SpotsService } from "./modules/spots/spots.service.js";

export interface Services {
  spotsService: SpotsService;
  prelevementsService: PrelevementsService;
}

/** Assemble la couche métier à partir d'une connexion Drizzle. */
export function buildServices(db: Database): Services {
  const spotsRepository = new SpotsRepository(db);
  const prelevementsRepository = new PrelevementsRepository(db);

  return {
    spotsService: new SpotsService(spotsRepository),
    prelevementsService: new PrelevementsService(
      prelevementsRepository,
      spotsRepository,
    ),
  };
}

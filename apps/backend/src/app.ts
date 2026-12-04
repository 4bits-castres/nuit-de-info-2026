import express from "express";
import type { Express } from "express";
import { errorHandler } from "./http/error-handler.js";
import { NotFoundError } from "./shared/errors.js";
import { createPrelevementsRouter } from "./modules/prelevements/prelevements.routes.js";
import type { PrelevementsService } from "./modules/prelevements/prelevements.service.js";
import { createSpotsRouter } from "./modules/spots/spots.routes.js";
import type { SpotsService } from "./modules/spots/spots.service.js";

export interface AppDependencies {
  spotsService: SpotsService;
  prelevementsService: PrelevementsService;
}

export function createApp(dependencies: AppDependencies): Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json({ limit: "100kb" }));

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use(
    "/api/spots",
    createSpotsRouter(dependencies.spotsService),
  );
  app.use(
    "/api/prelevements",
    createPrelevementsRouter(dependencies.prelevementsService),
  );

  app.use((_req, _res, next) => {
    next(new NotFoundError("Route introuvable"));
  });

  app.use(errorHandler);

  return app;
}

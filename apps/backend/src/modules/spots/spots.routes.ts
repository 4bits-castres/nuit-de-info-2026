import { Router } from "express";
import type { Request, Response } from "express";
import { getValidated } from "../../shared/http.js";
import { idParamSchema } from "../../shared/validation.js";
import { validate } from "../../http/validate.js";
import {
  createSpotSchema,
  listSpotsQuerySchema,
  updateSpotSchema,
} from "./spots.schema.js";
import type {
  CreateSpotInput,
  ListSpotsQuery,
  UpdateSpotInput,
} from "./spots.schema.js";
import type { SpotsService } from "./spots.service.js";

interface IdParams {
  id: string;
}

export function createSpotsRouter(service: SpotsService): Router {
  const router = Router();

  router.get("/", validate({ query: listSpotsQuerySchema }), async (req, res) => {
    const query = getValidated<ListSpotsQuery>(req, "query");
    const result = await service.list(query);
    res.status(200).json(result);
  });

  router.post("/", validate({ body: createSpotSchema }), async (req, res) => {
    const input = getValidated<CreateSpotInput>(req, "body");
    const spot = await service.create(input);
    res.status(201).json({ data: spot });
  });

  router.get("/:id", validate({ params: idParamSchema }), async (req, res) => {
    const { id } = getValidated<IdParams>(req, "params");
    const spot = await service.getById(id);
    res.status(200).json({ data: spot });
  });

  router.patch(
    "/:id",
    validate({ params: idParamSchema, body: updateSpotSchema }),
    async (req: Request, res: Response) => {
      const { id } = getValidated<IdParams>(req, "params");
      const input = getValidated<UpdateSpotInput>(req, "body");
      const spot = await service.update(id, input);
      res.status(200).json({ data: spot });
    },
  );

  router.delete(
    "/:id",
    validate({ params: idParamSchema }),
    async (req, res) => {
      const { id } = getValidated<IdParams>(req, "params");
      await service.delete(id);
      res.status(204).send();
    },
  );

  return router;
}

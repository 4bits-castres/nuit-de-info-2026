import { Router } from "express";
import { validate } from "../../http/validate.js";
import { getValidated } from "../../shared/http.js";
import { idParamSchema } from "../../shared/validation.js";
import {
  createPrelevementSchema,
  listPrelevementsQuerySchema,
  updatePrelevementSchema,
} from "./prelevements.schema.js";
import type {
  CreatePrelevementInput,
  ListPrelevementsQuery,
  UpdatePrelevementInput,
} from "./prelevements.schema.js";
import type { PrelevementsService } from "./prelevements.service.js";

interface IdParams {
  id: string;
}

export function createPrelevementsRouter(service: PrelevementsService): Router {
  const router = Router();

  router.get(
    "/",
    validate({ query: listPrelevementsQuerySchema }),
    async (req, res) => {
      const query = getValidated<ListPrelevementsQuery>(req, "query");
      const result = await service.list(query);
      res.status(200).json(result);
    },
  );

  router.post(
    "/",
    validate({ body: createPrelevementSchema }),
    async (req, res) => {
      const input = getValidated<CreatePrelevementInput>(req, "body");
      const prelevement = await service.create(input);
      res.status(201).json({ data: prelevement });
    },
  );

  router.get(
    "/:id",
    validate({ params: idParamSchema }),
    async (req, res) => {
      const { id } = getValidated<IdParams>(req, "params");
      const prelevement = await service.getById(id);
      res.status(200).json({ data: prelevement });
    },
  );

  router.patch(
    "/:id",
    validate({ params: idParamSchema, body: updatePrelevementSchema }),
    async (req, res) => {
      const { id } = getValidated<IdParams>(req, "params");
      const input = getValidated<UpdatePrelevementInput>(req, "body");
      const prelevement = await service.update(id, input);
      res.status(200).json({ data: prelevement });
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

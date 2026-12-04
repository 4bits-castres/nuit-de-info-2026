import { z } from "zod";
import {
  labelSchema,
  paginationQuerySchema,
} from "../../shared/validation.js";

const MAX_COUNT = 1_000_000;

const countSchema = z
  .number()
  .int("Le nombre doit être un entier")
  .min(0, "Le nombre doit être positif ou nul")
  .max(MAX_COUNT, `Le nombre ne peut pas dépasser ${MAX_COUNT}`);

export const createSpotSchema = z.strictObject({
  lieu: labelSchema("Le lieu", 200),
  nbBaigneurs: countSchema.optional(),
  nbPraticantsActivitesNautiques: countSchema.optional(),
  nbBateauxPeche: countSchema.optional(),
  nbBateauxLoisir: countSchema.optional(),
  nbBateauxVoile: countSchema.optional(),
});

export const updateSpotSchema = z
  .strictObject({
    lieu: labelSchema("Le lieu", 200),
    nbBaigneurs: countSchema,
    nbPraticantsActivitesNautiques: countSchema,
    nbBateauxPeche: countSchema,
    nbBateauxLoisir: countSchema,
    nbBateauxVoile: countSchema,
  })
  .partial()
  .refine((input) => Object.keys(input).length > 0, {
    message: "Au moins un champ doit être fourni",
  });

export const listSpotsQuerySchema = paginationQuerySchema.extend({
  search: labelSchema("La recherche", 200).optional(),
});

export type CreateSpotInput = z.infer<typeof createSpotSchema>;
export type UpdateSpotInput = z.infer<typeof updateSpotSchema>;
export type ListSpotsQuery = z.infer<typeof listSpotsQuerySchema>;

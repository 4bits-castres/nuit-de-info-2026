import { z } from "zod";
import {
  isoDateSchema,
  labelSchema,
  paginationQuerySchema,
  timeSchema,
  uuidSchema,
} from "../../shared/validation.js";

export const createPrelevementSchema = z.strictObject({
  ville: labelSchema("La ville", 120),
  spotId: uuidSchema,
  surfeur: labelSchema("Le surfeur", 120),
  datePrelevement: isoDateSchema,
  heureDebutBaignade: timeSchema,
  heureFinBaignade: timeSchema,
});

export const updatePrelevementSchema = z
  .strictObject({
    ville: labelSchema("La ville", 120),
    spotId: uuidSchema,
    surfeur: labelSchema("Le surfeur", 120),
    datePrelevement: isoDateSchema,
    heureDebutBaignade: timeSchema,
    heureFinBaignade: timeSchema,
  })
  .partial()
  .refine((input) => Object.keys(input).length > 0, {
    message: "Au moins un champ doit être fourni",
  });

export const listPrelevementsQuerySchema = paginationQuerySchema
  .extend({
    ville: labelSchema("La ville", 120).optional(),
    surfeur: labelSchema("Le surfeur", 120).optional(),
    spotId: uuidSchema.optional(),
    dateFrom: isoDateSchema.optional(),
    dateTo: isoDateSchema.optional(),
  })
  .refine(
    (query) =>
      query.dateFrom === undefined ||
      query.dateTo === undefined ||
      query.dateFrom <= query.dateTo,
    {
      message: "dateFrom doit être antérieure ou égale à dateTo",
      path: ["dateFrom"],
    },
  );

export type CreatePrelevementInput = z.infer<typeof createPrelevementSchema>;
export type UpdatePrelevementInput = z.infer<typeof updatePrelevementSchema>;
export type ListPrelevementsQuery = z.infer<
  typeof listPrelevementsQuerySchema
>;

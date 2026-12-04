import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { ValidationError } from "../shared/errors.js";

export interface ValidationSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

const SOURCES = ["params", "query", "body"] as const;

/**
 * Valide et transforme `req.params`, `req.query` et/ou `req.body`.
 * Les valeurs propres sont exposées via `req.validated` (voir `getValidated`).
 */
export function validate(schemas: ValidationSchemas): RequestHandler {
  return (req, _res, next) => {
    const validated: Partial<
      Record<"body" | "query" | "params", unknown>
    > = {};

    for (const source of SOURCES) {
      const schema = schemas[source];
      if (schema === undefined) {
        continue;
      }

      const result = schema.safeParse(req[source]);
      if (!result.success) {
        next(new ValidationError(result.error));
        return;
      }

      validated[source] = result.data;
    }

    req.validated = validated;
    next();
  };
}

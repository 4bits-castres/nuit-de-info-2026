import type { Request } from "express";

export type ValidationSource = "body" | "query" | "params";

/**
 * Récupère les données validées par le middleware `validate`.
 * Le cast est sûr : le schéma associé à la route fixe la forme des données.
 */
export function getValidated<T>(req: Request, source: ValidationSource): T {
  return req.validated?.[source] as T;
}

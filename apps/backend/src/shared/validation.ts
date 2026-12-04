import { z } from "zod";

/** Identifiant UUID v4 (ou variante acceptée par PostgreSQL). */
export const uuidSchema = z.string().uuid("Identifiant invalide");

export const idParamSchema = z.strictObject({
  id: uuidSchema,
});

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d(?::00)?$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Vérifie qu'une chaîne `YYYY-MM-DD` représente une date réelle
 * (rejette notamment le 30 février ou le mois 13).
 */
export function isValidDateString(value: string): boolean {
  if (!DATE_PATTERN.test(value)) {
    return false;
  }

  const parts = value.split("-");
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export const isoDateSchema = z
  .string()
  .regex(DATE_PATTERN, "La date doit respecter le format AAAA-MM-JJ")
  .refine(
    isValidDateString,
    "La date fournie n'existe pas dans le calendrier",
  );

/** Normalise `HH:MM` en `HH:MM:SS` (les secondes sont toujours nulles). */
export function normalizeTime(value: string): string {
  return value.length === 5 ? `${value}:00` : value;
}

export const timeSchema = z
  .string()
  .trim()
  .regex(
    TIME_PATTERN,
    "L'heure doit respecter le format HH:MM ou HH:MM:SS",
  )
  .transform(normalizeTime);

/** Convertit une heure `HH:MM(:SS)` en minutes depuis minuit. */
export function timeToMinutes(value: string): number {
  const parts = value.split(":");
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  return hours * 60 + minutes;
}

/**
 * Calcule une durée de baignade en minutes.
 * Retourne `null` si la fin n'est pas strictement postérieure au début.
 */
export function computeBathingDuration(
  start: string,
  end: string,
): number | null {
  const duration = timeToMinutes(end) - timeToMinutes(start);
  return duration > 0 ? duration : null;
}

/** Supprime les espaces superflus d'un libellé libre. */
export function normalizeLabel(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

/**
 * Valide et normalise un libellé texte (ville, surfeur, lieu).
 */
export function labelSchema(label: string, maxLength: number, minLength = 1) {
  return z
    .string()
    .transform(normalizeLabel)
    .pipe(
      z
        .string()
        .min(minLength, `${label} est requis`)
        .max(
          maxLength,
          `${label} ne doit pas dépasser ${maxLength} caractères`,
        ),
    );
}

/** Échappe les jokers LIKE pour qu'une recherche soit traitée littéralement. */
export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

export const paginationQuerySchema = z.object({
  page: z.coerce
    .number()
    .int("La page doit être un entier")
    .min(1, "La page doit être supérieure ou égale à 1")
    .default(1),
  limit: z.coerce
    .number()
    .int("La limite doit être un entier")
    .min(1, "La limite doit être supérieure ou égale à 1")
    .max(100, "La limite ne peut pas dépasser 100")
    .default(20),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export interface PaginationParams {
  limit: number;
  offset: number;
}

export function toOffset(query: PaginationQuery): PaginationParams {
  return {
    limit: query.limit,
    offset: (query.page - 1) * query.limit,
  };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function buildPaginationMeta(
  total: number,
  page: number,
  limit: number,
): PaginationMeta {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

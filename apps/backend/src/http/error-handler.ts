import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import {
  AppError,
  BadRequestError,
  ConflictError,
  ValidationError,
} from "../shared/errors.js";

interface ErrorPayload {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isPostgresError(
  error: unknown,
): error is Record<string, unknown> & { code: string } {
  return isRecord(error) && typeof error.code === "string";
}

/**
 * Drizzle encapsule les erreurs du driver dans une `DrizzleQueryError`
 * dont la cause porte le code PostgreSQL.
 */
function extractPostgresError(
  error: unknown,
): (Record<string, unknown> & { code: string }) | null {
  if (isPostgresError(error)) {
    return error;
  }
  if (isRecord(error) && isPostgresError(error.cause)) {
    return error.cause;
  }
  return null;
}

function isBodyParserError(error: unknown, type: string): boolean {
  return isRecord(error) && error.type === type;
}

/**
 * Convertit n'importe quelle erreur (applicative, Zod, PostgreSQL, JSON…)
 * en `AppError` sérialisable par le client.
 */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  if (error instanceof ZodError) {
    return new ValidationError(error);
  }

  if (isBodyParserError(error, "entity.parse.failed")) {
    return new BadRequestError(
      "Le corps de la requête n'est pas un JSON valide",
    );
  }

  if (isBodyParserError(error, "entity.too.large")) {
    return new AppError(
      413,
      "PAYLOAD_TOO_LARGE",
      "Le corps de la requête est trop volumineux",
    );
  }

  const postgresError = extractPostgresError(error);
  if (postgresError !== null) {
    switch (postgresError.code) {
      case "23505":
        return new ConflictError("La ressource existe déjà");
      case "23503":
      // PostgreSQL peut renvoyer 23001 (restrict_violation) selon la
      // contrainte de clé étrangère rencontrée.
      case "23001":
        return new ConflictError(
          "La ressource est référencée par d'autres données",
        );
      case "22P02":
        return new BadRequestError("Format de donnée invalide");
      default:
        break;
    }
  }

  return new AppError(
    500,
    "INTERNAL_ERROR",
    "Une erreur interne est survenue",
  );
}

/**
 * Middleware d'erreur final. Il ne fuit jamais les détails techniques
 * d'une erreur inattendue au client.
 */
export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(error);
    return;
  }

  const appError = toAppError(error);

  if (appError.statusCode >= 500 && process.env.NODE_ENV !== "test") {
    console.error(error);
  }

  const payload: ErrorPayload = {
    error: {
      code: appError.code,
      message: appError.message,
    },
  };

  if (appError.details !== undefined) {
    payload.error.details = appError.details;
  }

  res.status(appError.statusCode).json(payload);
}

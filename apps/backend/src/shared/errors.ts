import { ZodError } from "zod";

export interface ValidationIssue {
  path: string;
  code: string;
  message: string;
}

/**
 * Erreur applicative portant un statut HTTP et un code stable, exposés au
 * client par le middleware d'erreur.
 */
export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details: unknown;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class BadRequestError extends AppError {
  constructor(message: string, details?: unknown) {
    super(400, "BAD_REQUEST", message, details);
  }
}

export class ValidationError extends AppError {
  constructor(error: ZodError) {
    super(
      400,
      "VALIDATION_ERROR",
      "Les données fournies sont invalides",
      formatZodIssues(error),
    );
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Ressource introuvable") {
    super(404, "NOT_FOUND", message);
  }
}

export class ConflictError extends AppError {
  constructor(message = "La ressource est en conflit avec l'état actuel") {
    super(409, "CONFLICT", message);
  }
}

/** Transforme les erreurs Zod en une liste sérialisable et stable. */
export function formatZodIssues(error: ZodError): ValidationIssue[] {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    code: issue.code,
    message: issue.message,
  }));
}

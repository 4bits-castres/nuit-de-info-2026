import type { NextFunction, Request, Response } from "express";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { errorHandler } from "../../src/http/error-handler.js";
import { AppError } from "../../src/shared/errors.js";

function createResponse() {
  const json = vi.fn();
  const status = vi.fn();
  const res = { headersSent: false, status, json };
  status.mockReturnValue(res);
  json.mockReturnValue(res);
  return res;
}

function run(error: unknown) {
  const res = createResponse();
  const next = vi.fn();
  errorHandler(
    error,
    {} as Request,
    res as unknown as Response,
    next as unknown as NextFunction,
  );
  return { res, next };
}

const originalNodeEnv = process.env.NODE_ENV;

afterEach(() => {
  process.env.NODE_ENV = originalNodeEnv;
  vi.restoreAllMocks();
});

describe("errorHandler", () => {
  it("sérialise une AppError avec ses détails", () => {
    const { res, next } = run(
      new AppError(422, "CUSTOM", "Message", { field: "x" }),
    );

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(422);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: "CUSTOM",
        message: "Message",
        details: { field: "x" },
      },
    });
  });

  it("omet les détails absents", () => {
    const { res } = run(new AppError(400, "CUSTOM", "Message"));

    expect(res.json).toHaveBeenCalledWith({
      error: { code: "CUSTOM", message: "Message" },
    });
  });

  it("convertit une ZodError en 400 VALIDATION_ERROR", () => {
    const result = z
      .object({ name: z.string(), age: z.number() })
      .safeParse({ name: 42 });
    const { res } = run(result.error);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: "VALIDATION_ERROR",
        message: "Les données fournies sont invalides",
        details: expect.arrayContaining([
          expect.objectContaining({ path: "name" }),
          expect.objectContaining({ path: "age" }),
        ]),
      },
    });
  });

  it("gère un JSON invalide", () => {
    const { res } = run({ type: "entity.parse.failed" });

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: "BAD_REQUEST",
        message: "Le corps de la requête n'est pas un JSON valide",
      },
    });
  });

  it("gère un corps de requête trop volumineux", () => {
    const { res } = run({ type: "entity.too.large" });

    expect(res.status).toHaveBeenCalledWith(413);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: "PAYLOAD_TOO_LARGE",
        message: "Le corps de la requête est trop volumineux",
      },
    });
  });

  it.each([
    ["23505", 409, "CONFLICT"],
    ["23503", 409, "CONFLICT"],
    ["23001", 409, "CONFLICT"],
    ["22P02", 400, "BAD_REQUEST"],
  ])("convertit l'erreur PostgreSQL %s", (code, status, expectedCode) => {
    const { res } = run({ code });

    expect(res.status).toHaveBeenCalledWith(status);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        error: expect.objectContaining({ code: expectedCode }),
      }),
    );
  });

  it("convertit une erreur PostgreSQL encapsulée par Drizzle", () => {
    const { res } = run({
      message: "Failed query",
      cause: { code: "23001" },
    });

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: "CONFLICT",
        message: "La ressource est référencée par d'autres données",
      },
    });
  });

  it("renvoie 500 pour un code PostgreSQL inconnu", () => {
    const { res } = run({ code: "XX000" });

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: "INTERNAL_ERROR",
        message: "Une erreur interne est survenue",
      },
    });
  });

  it("renvoie 500 pour une erreur inattendue", () => {
    const { res } = run(new Error("boom"));

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: "INTERNAL_ERROR",
        message: "Une erreur interne est survenue",
      },
    });
  });

  it("ne journalise pas les 500 en environnement de test", () => {
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    process.env.NODE_ENV = "test";

    run(new Error("boom"));

    expect(consoleSpy).not.toHaveBeenCalled();
  });

  it("journalise les 500 hors environnement de test", () => {
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    process.env.NODE_ENV = "development";

    run(new Error("boom"));

    expect(consoleSpy).toHaveBeenCalledTimes(1);
  });

  it("délègue à next si les en-têtes sont déjà envoyés", () => {
    const res = createResponse();
    res.headersSent = true;
    const next = vi.fn();

    errorHandler(
      new Error("boom"),
      {} as Request,
      res as unknown as Response,
      next as unknown as NextFunction,
    );

    expect(next).toHaveBeenCalledWith(expect.any(Error));
    expect(res.status).not.toHaveBeenCalled();
  });

  it("ignore les objets dont le code n'est pas une chaîne", () => {
    const { res } = run({ code: 23505 });

    expect(res.status).toHaveBeenCalledWith(500);
  });
});

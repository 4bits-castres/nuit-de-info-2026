import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import type { PrelevementsService } from "../../src/modules/prelevements/prelevements.service.js";
import type { SpotsService } from "../../src/modules/spots/spots.service.js";

describe("application Express", () => {
  it("expose un endpoint de santé", async () => {
    const app = createApp({
      spotsService: {} as SpotsService,
      prelevementsService: {} as PrelevementsService,
    });

    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });

  it("retourne 404 pour une route inconnue", async () => {
    const app = createApp({
      spotsService: {} as SpotsService,
      prelevementsService: {} as PrelevementsService,
    });

    const response = await request(app).get("/api/inconnu");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: "NOT_FOUND", message: "Route introuvable" },
    });
  });

  it("convertit une erreur métier inattendue en 500", async () => {
    const app = createApp({
      spotsService: {
        list: async () => {
          throw new Error("panne simulée");
        },
      } as unknown as SpotsService,
      prelevementsService: {} as PrelevementsService,
    });

    const response = await request(app).get("/api/spots");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "Une erreur interne est survenue",
      },
    });
  });
});

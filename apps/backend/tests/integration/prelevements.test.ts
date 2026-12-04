import request from "supertest";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import type { Spot } from "../../src/db/schema.js";
import {
  createPrelevement,
  createSpot,
  createTestContext,
  type TestContext,
} from "../helpers/test-context.js";

let context: TestContext;
let spotA: Spot;
let spotB: Spot;

const UNKNOWN_ID = "11111111-1111-4111-8111-111111111111";

beforeAll(async () => {
  context = await createTestContext();
});

afterAll(async () => {
  await context.close();
});

beforeEach(async () => {
  await context.reset();
  spotA = await createSpot(context.app, { lieu: "La Torche" });
  spotB = await createSpot(context.app, { lieu: "Hossegor" });
});

function validPayload(overrides: Record<string, unknown> = {}) {
  return {
    ville: "La Rochelle",
    spotId: spotA.id,
    surfeur: "Alice",
    datePrelevement: "2026-01-15",
    heureDebutBaignade: "08:30",
    heureFinBaignade: "10:00",
    ...overrides,
  };
}

describe("POST /api/prelevements", () => {
  it("crée un prélèvement et calcule la durée", async () => {
    const response = await request(context.app)
      .post("/api/prelevements")
      .send(validPayload());

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      ville: "La Rochelle",
      spotId: spotA.id,
      surfeur: "Alice",
      datePrelevement: "2026-01-15",
      heureDebutBaignade: "08:30:00",
      heureFinBaignade: "10:00:00",
      dureeBaignade: 90,
      spot: { id: spotA.id, lieu: "La Torche" },
    });
    expect(response.body.data.id).toEqual(expect.any(String));
  });

  it("normalise les libellés et accepte les secondes nulles", async () => {
    const response = await request(context.app)
      .post("/api/prelevements")
      .send(
        validPayload({
          ville: "  La   Rochelle ",
          surfeur: " Jean   Dupont ",
          heureDebutBaignade: "08:30:00",
        }),
      );

    expect(response.status).toBe(201);
    expect(response.body.data.ville).toBe("La Rochelle");
    expect(response.body.data.surfeur).toBe("Jean Dupont");
    expect(response.body.data.heureDebutBaignade).toBe("08:30:00");
  });

  it("refuse une heure de fin antérieure ou égale au début", async () => {
    const equal = await request(context.app)
      .post("/api/prelevements")
      .send(validPayload({ heureFinBaignade: "08:30" }));
    const reversed = await request(context.app)
      .post("/api/prelevements")
      .send(validPayload({ heureFinBaignade: "07:45" }));

    expect(equal.status).toBe(400);
    expect(equal.body.error.code).toBe("BAD_REQUEST");
    expect(reversed.status).toBe(400);
    expect(reversed.body.error.code).toBe("BAD_REQUEST");
  });

  it("retourne 404 si le spot n'existe pas", async () => {
    const response = await request(context.app)
      .post("/api/prelevements")
      .send(validPayload({ spotId: UNKNOWN_ID }));

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: "NOT_FOUND", message: "Spot introuvable" },
    });
  });

  it.each([
    [{ spotId: "nope" }, "uuid invalide"],
    [{ datePrelevement: "2026-02-30" }, "date inexistante"],
    [{ heureDebutBaignade: "25:00" }, "heure invalide"],
    [{ ville: "   " }, "ville vide"],
    [{ inconnu: true }, "champ inconnu"],
  ])("rejette les données invalides %# (%s)", async (overrides, _label) => {
    const response = await request(context.app)
      .post("/api/prelevements")
      .send(validPayload(overrides));

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejette un corps JSON invalide", async () => {
    const response = await request(context.app)
      .post("/api/prelevements")
      .set("Content-Type", "application/json")
      .send("{ invalid");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("BAD_REQUEST");
  });
});

describe("GET /api/prelevements", () => {
  it("retourne les prélèvements du plus récent au plus ancien", async () => {
    await createPrelevement(context.app, {
      spotId: spotA.id,
      surfeur: "Alice",
      datePrelevement: "2026-01-10",
    });
    await createPrelevement(context.app, {
      spotId: spotB.id,
      surfeur: "Bob",
      datePrelevement: "2026-01-20",
    });
    await createPrelevement(context.app, {
      spotId: spotA.id,
      surfeur: "Alicia",
      datePrelevement: "2026-01-15",
    });

    const response = await request(context.app).get("/api/prelevements");

    expect(response.status).toBe(200);
    expect(
      response.body.data.map((item: { surfeur: string }) => item.surfeur),
    ).toEqual(["Bob", "Alicia", "Alice"]);
    expect(response.body.data[0].spot).toMatchObject({ id: spotB.id });
    expect(response.body.meta).toEqual({
      page: 1,
      limit: 20,
      total: 3,
      totalPages: 1,
    });
  });

  it("filtre par ville, surfeur et spot", async () => {
    const alice = await createPrelevement(context.app, {
      spotId: spotA.id,
      ville: "La Rochelle",
      surfeur: "Alice",
      datePrelevement: "2026-01-10",
    });
    const bob = await createPrelevement(context.app, {
      spotId: spotB.id,
      ville: "Biarritz",
      surfeur: "Bob",
      datePrelevement: "2026-01-20",
    });
    const alicia = await createPrelevement(context.app, {
      spotId: spotA.id,
      ville: "La Rochelle",
      surfeur: "Alicia",
      datePrelevement: "2026-01-15",
    });

    const byVille = await request(context.app).get(
      "/api/prelevements?ville=rochelle",
    );
    const bySurfeur = await request(context.app).get(
      "/api/prelevements?surfeur=ali",
    );
    const bySpot = await request(context.app).get(
      `/api/prelevements?spotId=${spotB.id}`,
    );

    expect(byVille.body.data.map((item: { id: string }) => item.id)).toEqual([
      alicia.id,
      alice.id,
    ]);
    expect(bySurfeur.body.meta.total).toBe(2);
    expect(bySpot.body.data.map((item: { id: string }) => item.id)).toEqual([
      bob.id,
    ]);
  });

  it("filtre par plage de dates", async () => {
    await createPrelevement(context.app, {
      spotId: spotA.id,
      datePrelevement: "2026-01-10",
    });
    await createPrelevement(context.app, {
      spotId: spotA.id,
      datePrelevement: "2026-01-15",
    });
    await createPrelevement(context.app, {
      spotId: spotA.id,
      datePrelevement: "2026-01-20",
    });

    const from = await request(context.app).get(
      "/api/prelevements?dateFrom=2026-01-15",
    );
    const until = await request(context.app).get(
      "/api/prelevements?dateTo=2026-01-15",
    );
    const combined = await request(context.app).get(
      "/api/prelevements?ville=La%20Rochelle&dateFrom=2026-01-15&spotId=" +
        spotA.id,
    );

    expect(from.body.meta.total).toBe(2);
    expect(until.body.meta.total).toBe(2);
    expect(combined.body.meta.total).toBe(2);
  });

  it("pagine les résultats", async () => {
    await createPrelevement(context.app, {
      spotId: spotA.id,
      surfeur: "Alice",
      datePrelevement: "2026-01-10",
    });
    await createPrelevement(context.app, {
      spotId: spotA.id,
      surfeur: "Bob",
      datePrelevement: "2026-01-15",
    });
    await createPrelevement(context.app, {
      spotId: spotA.id,
      surfeur: "Carol",
      datePrelevement: "2026-01-20",
    });

    const response = await request(context.app).get(
      "/api/prelevements?page=2&limit=1",
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].surfeur).toBe("Bob");
    expect(response.body.meta).toEqual({
      page: 2,
      limit: 1,
      total: 3,
      totalPages: 3,
    });
  });

  it("rejette une plage de dates inversée", async () => {
    const response = await request(context.app).get(
      "/api/prelevements?dateFrom=2026-02-01&dateTo=2026-01-01",
    );

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejette un filtre spotId invalide", async () => {
    const response = await request(context.app).get(
      "/api/prelevements?spotId=nope",
    );

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("GET /api/prelevements/:id", () => {
  it("retourne le prélèvement demandé avec son spot", async () => {
    const created = await createPrelevement(context.app, {
      spotId: spotA.id,
    });

    const response = await request(context.app).get(
      `/api/prelevements/${created.id}`,
    );

    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe(created.id);
    expect(response.body.data.spot).toMatchObject({
      id: spotA.id,
      lieu: "La Torche",
    });
  });

  it("retourne 404 pour un prélèvement inconnu", async () => {
    const response = await request(context.app).get(
      `/api/prelevements/${UNKNOWN_ID}`,
    );

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("retourne 400 pour un identifiant invalide", async () => {
    const response = await request(context.app).get(
      "/api/prelevements/nope",
    );

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("PATCH /api/prelevements/:id", () => {
  it("met à jour la ville sans modifier la durée", async () => {
    const created = await createPrelevement(context.app, {
      spotId: spotA.id,
    });

    const response = await request(context.app)
      .patch(`/api/prelevements/${created.id}`)
      .send({ ville: "  Biarritz " });

    expect(response.status).toBe(200);
    expect(response.body.data.ville).toBe("Biarritz");
    expect(response.body.data.dureeBaignade).toBe(90);
    expect(response.body.data.heureDebutBaignade).toBe("08:30:00");
  });

  it("recalcule la durée quand l'heure de début change", async () => {
    const created = await createPrelevement(context.app, {
      spotId: spotA.id,
    });

    const response = await request(context.app)
      .patch(`/api/prelevements/${created.id}`)
      .send({ heureDebutBaignade: "09:00" });

    expect(response.status).toBe(200);
    expect(response.body.data.heureDebutBaignade).toBe("09:00:00");
    expect(response.body.data.dureeBaignade).toBe(60);
  });

  it("recalcule la durée quand l'heure de fin change", async () => {
    const created = await createPrelevement(context.app, {
      spotId: spotA.id,
    });

    const response = await request(context.app)
      .patch(`/api/prelevements/${created.id}`)
      .send({ heureFinBaignade: "09:15" });

    expect(response.status).toBe(200);
    expect(response.body.data.heureFinBaignade).toBe("09:15:00");
    expect(response.body.data.dureeBaignade).toBe(45);
  });

  it("recalcule la durée quand les deux heures changent", async () => {
    const created = await createPrelevement(context.app, {
      spotId: spotA.id,
    });

    const response = await request(context.app)
      .patch(`/api/prelevements/${created.id}`)
      .send({
        heureDebutBaignade: "06:00",
        heureFinBaignade: "07:30",
      });

    expect(response.status).toBe(200);
    expect(response.body.data.dureeBaignade).toBe(90);
  });

  it("refuse une nouvelle plage horaire incohérente", async () => {
    const created = await createPrelevement(context.app, {
      spotId: spotA.id,
    });

    const response = await request(context.app)
      .patch(`/api/prelevements/${created.id}`)
      .send({ heureDebutBaignade: "11:00" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("BAD_REQUEST");
  });

  it("déplace le prélèvement vers un autre spot", async () => {
    const created = await createPrelevement(context.app, {
      spotId: spotA.id,
    });

    const response = await request(context.app)
      .patch(`/api/prelevements/${created.id}`)
      .send({ spotId: spotB.id, datePrelevement: "2026-02-01", surfeur: " Bob " });

    expect(response.status).toBe(200);
    expect(response.body.data.spotId).toBe(spotB.id);
    expect(response.body.data.spot).toMatchObject({ id: spotB.id });
    expect(response.body.data.datePrelevement).toBe("2026-02-01");
    expect(response.body.data.surfeur).toBe("Bob");
  });

  it("retourne 404 si le nouveau spot n'existe pas", async () => {
    const created = await createPrelevement(context.app, {
      spotId: spotA.id,
    });

    const response = await request(context.app)
      .patch(`/api/prelevements/${created.id}`)
      .send({ spotId: UNKNOWN_ID });

    expect(response.status).toBe(404);
    expect(response.body.error.message).toBe("Spot introuvable");
  });

  it("rejette un spotId invalide", async () => {
    const created = await createPrelevement(context.app, {
      spotId: spotA.id,
    });

    const response = await request(context.app)
      .patch(`/api/prelevements/${created.id}`)
      .send({ spotId: "nope" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejette un corps vide", async () => {
    const created = await createPrelevement(context.app, {
      spotId: spotA.id,
    });

    const response = await request(context.app)
      .patch(`/api/prelevements/${created.id}`)
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("retourne 404 pour un prélèvement inconnu", async () => {
    const response = await request(context.app)
      .patch(`/api/prelevements/${UNKNOWN_ID}`)
      .send({ ville: "Biarritz" });

    expect(response.status).toBe(404);
  });
});

describe("DELETE /api/prelevements/:id", () => {
  it("supprime un prélèvement", async () => {
    const created = await createPrelevement(context.app, {
      spotId: spotA.id,
    });

    const deletion = await request(context.app).delete(
      `/api/prelevements/${created.id}`,
    );

    expect(deletion.status).toBe(204);

    const getResponse = await request(context.app).get(
      `/api/prelevements/${created.id}`,
    );
    expect(getResponse.status).toBe(404);
  });

  it("retourne 404 pour un prélèvement inconnu", async () => {
    const response = await request(context.app).delete(
      `/api/prelevements/${UNKNOWN_ID}`,
    );

    expect(response.status).toBe(404);
  });
});

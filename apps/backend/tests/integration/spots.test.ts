import request from "supertest";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import {
  createPrelevement,
  createSpot,
  createTestContext,
  type TestContext,
} from "../helpers/test-context.js";

let context: TestContext;

beforeAll(async () => {
  context = await createTestContext();
});

afterAll(async () => {
  await context.close();
});

beforeEach(async () => {
  await context.reset();
});

describe("POST /api/spots", () => {
  it("crée un spot avec les compteurs à zéro par défaut", async () => {
    const response = await request(context.app)
      .post("/api/spots")
      .send({ lieu: "  La   Torche " });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      lieu: "La Torche",
      nbBaigneurs: 0,
      nbPraticantsActivitesNautiques: 0,
      nbBateauxPeche: 0,
      nbBateauxLoisir: 0,
      nbBateauxVoile: 0,
    });
    expect(response.body.data.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });

  it("crée un spot avec tous les compteurs", async () => {
    const response = await request(context.app)
      .post("/api/spots")
      .send({
        lieu: "Hossegor",
        nbBaigneurs: 42,
        nbPraticantsActivitesNautiques: 12,
        nbBateauxPeche: 3,
        nbBateauxLoisir: 7,
        nbBateauxVoile: 2,
      });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      lieu: "Hossegor",
      nbBaigneurs: 42,
      nbPraticantsActivitesNautiques: 12,
      nbBateauxPeche: 3,
      nbBateauxLoisir: 7,
      nbBateauxVoile: 2,
    });
  });

  it("refuse un lieu déjà utilisé, sans tenir compte de la casse", async () => {
    await createSpot(context.app, { lieu: "La Torche" });

    const response = await request(context.app)
      .post("/api/spots")
      .send({ lieu: "la torche" });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: {
        code: "CONFLICT",
        message: "Un spot avec ce lieu existe déjà",
      },
    });
  });

  it("renvoie les détails de validation", async () => {
    const response = await request(context.app)
      .post("/api/spots")
      .send({ lieu: "", nbBaigneurs: -1 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: "lieu" }),
        expect.objectContaining({ path: "nbBaigneurs" }),
      ]),
    );
  });

  it("rejette les champs inconnus", async () => {
    const response = await request(context.app)
      .post("/api/spots")
      .send({ lieu: "La Torche", couleur: "bleu" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("GET /api/spots", () => {
  it("retourne une liste vide avec des métadonnées cohérentes", async () => {
    const response = await request(context.app).get("/api/spots");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });
  });

  it("trie les spots par ordre alphabétique", async () => {
    await createSpot(context.app, { lieu: "Zumaia" });
    await createSpot(context.app, { lieu: "Anglet" });
    await createSpot(context.app, { lieu: "Mundaka" });

    const response = await request(context.app).get("/api/spots");

    expect(response.status).toBe(200);
    expect(response.body.data.map((spot: { lieu: string }) => spot.lieu)).toEqual(
      ["Anglet", "Mundaka", "Zumaia"],
    );
    expect(response.body.meta.total).toBe(3);
  });

  it("filtre sur le lieu, sans tenir compte de la casse", async () => {
    await createSpot(context.app, { lieu: "La Torche" });
    await createSpot(context.app, { lieu: "Hossegor" });

    const response = await request(context.app).get("/api/spots?search=TORCHE");

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].lieu).toBe("La Torche");
    expect(response.body.meta.total).toBe(1);
  });

  it("traite les jokers LIKE comme des caractères littéraux", async () => {
    await createSpot(context.app, { lieu: "100% Surf" });
    await createSpot(context.app, { lieu: "100x Surf" });

    const response = await request(context.app).get(
      `/api/spots?search=${encodeURIComponent("100%")}`,
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].lieu).toBe("100% Surf");
  });

  it("pagine les résultats", async () => {
    await createSpot(context.app, { lieu: "Zumaia" });
    await createSpot(context.app, { lieu: "Anglet" });
    await createSpot(context.app, { lieu: "Mundaka" });

    const page2 = await request(context.app).get(
      "/api/spots?page=2&limit=2",
    );

    expect(page2.status).toBe(200);
    expect(page2.body.data).toHaveLength(1);
    expect(page2.body.data[0].lieu).toBe("Zumaia");
    expect(page2.body.meta).toEqual({
      page: 2,
      limit: 2,
      total: 3,
      totalPages: 2,
    });
  });

  it("rejette une limite trop grande", async () => {
    const response = await request(context.app).get("/api/spots?limit=101");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("GET /api/spots/:id", () => {
  it("retourne le spot demandé", async () => {
    const created = await createSpot(context.app, { lieu: "La Torche" });

    const response = await request(context.app).get(
      `/api/spots/${created.id}`,
    );

    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe(created.id);
    expect(response.body.data.lieu).toBe("La Torche");
  });

  it("retourne 404 pour un identifiant inconnu", async () => {
    const response = await request(context.app).get(
      "/api/spots/11111111-1111-4111-8111-111111111111",
    );

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("retourne 400 pour un identifiant invalide", async () => {
    const response = await request(context.app).get("/api/spots/nope");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("PATCH /api/spots/:id", () => {
  it("met à jour partiellement les compteurs", async () => {
    const created = await createSpot(context.app, {
      lieu: "La Torche",
      nbBaigneurs: 5,
    });

    const response = await request(context.app)
      .patch(`/api/spots/${created.id}`)
      .send({ nbBaigneurs: 10, nbBateauxPeche: 2 });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      id: created.id,
      lieu: "La Torche",
      nbBaigneurs: 10,
      nbBateauxPeche: 2,
      nbBateauxLoisir: 0,
    });
  });

  it("autorise de changer uniquement la casse du lieu", async () => {
    const created = await createSpot(context.app, { lieu: "La Torche" });

    const response = await request(context.app)
      .patch(`/api/spots/${created.id}`)
      .send({ lieu: "LA TORCHE" });

    expect(response.status).toBe(200);
    expect(response.body.data.lieu).toBe("LA TORCHE");
  });

  it("refuse un lieu déjà utilisé par un autre spot", async () => {
    await createSpot(context.app, { lieu: "La Torche" });
    const other = await createSpot(context.app, { lieu: "Hossegor" });

    const response = await request(context.app)
      .patch(`/api/spots/${other.id}`)
      .send({ lieu: "la torche" });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("CONFLICT");
  });

  it("rejette un corps vide", async () => {
    const created = await createSpot(context.app);

    const response = await request(context.app)
      .patch(`/api/spots/${created.id}`)
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("retourne 404 pour un spot inconnu", async () => {
    const response = await request(context.app)
      .patch("/api/spots/11111111-1111-4111-8111-111111111111")
      .send({ nbBaigneurs: 3 });

    expect(response.status).toBe(404);
  });
});

describe("DELETE /api/spots/:id", () => {
  it("supprime un spot sans prélèvement", async () => {
    const created = await createSpot(context.app);

    const deletion = await request(context.app).delete(
      `/api/spots/${created.id}`,
    );

    expect(deletion.status).toBe(204);
    expect(deletion.text).toBe("");

    const getResponse = await request(context.app).get(
      `/api/spots/${created.id}`,
    );
    expect(getResponse.status).toBe(404);
  });

  it("retourne 404 pour un spot inconnu", async () => {
    const response = await request(context.app).delete(
      "/api/spots/11111111-1111-4111-8111-111111111111",
    );

    expect(response.status).toBe(404);
  });

  it("refuse de supprimer un spot référencé par un prélèvement", async () => {
    const created = await createSpot(context.app);
    await createPrelevement(context.app, { spotId: created.id });

    const response = await request(context.app).delete(
      `/api/spots/${created.id}`,
    );

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: {
        code: "CONFLICT",
        message: "La ressource est référencée par d'autres données",
      },
    });
  });
});

import { describe, expect, it } from "vitest";
import {
  createSpotSchema,
  listSpotsQuerySchema,
  updateSpotSchema,
} from "../../src/modules/spots/spots.schema.js";

describe("createSpotSchema", () => {
  it("accepte un lieu seul et normalise les espaces", () => {
    expect(
      createSpotSchema.parse({ lieu: "  La   Torche  " }),
    ).toEqual({ lieu: "La Torche" });
  });

  it("accepte tous les compteurs", () => {
    expect(
      createSpotSchema.parse({
        lieu: "Hossegor",
        nbBaigneurs: 10,
        nbPraticantsActivitesNautiques: 4,
        nbBateauxPeche: 2,
        nbBateauxLoisir: 3,
        nbBateauxVoile: 1,
      }),
    ).toEqual({
      lieu: "Hossegor",
      nbBaigneurs: 10,
      nbPraticantsActivitesNautiques: 4,
      nbBateauxPeche: 2,
      nbBateauxLoisir: 3,
      nbBateauxVoile: 1,
    });
  });

  it.each([
    [{}, "lieu manquant"],
    [{ lieu: "" }, "lieu vide"],
    [{ lieu: "   " }, "lieu blanc"],
    [{ lieu: "x".repeat(201) }, "lieu trop long"],
    [{ lieu: "Spot", nbBaigneurs: -1 }, "compteur négatif"],
    [{ lieu: "Spot", nbBaigneurs: 1.5 }, "compteur non entier"],
    [{ lieu: "Spot", nbBateauxPeche: 1_000_001 }, "compteur trop grand"],
    [{ lieu: "Spot", inconnu: true }, "champ inconnu"],
  ])("rejette %# (%s)", (input, _label) => {
    expect(createSpotSchema.safeParse(input).success).toBe(false);
  });
});

describe("updateSpotSchema", () => {
  it("accepte une mise à jour partielle", () => {
    expect(updateSpotSchema.parse({ nbBaigneurs: 42 })).toEqual({
      nbBaigneurs: 42,
    });
    expect(updateSpotSchema.parse({ lieu: " La   Torche " })).toEqual({
      lieu: "La Torche",
    });
  });

  it("rejette un corps vide", () => {
    expect(updateSpotSchema.safeParse({}).success).toBe(false);
  });

  it("rejette les champs inconnus et les valeurs invalides", () => {
    expect(
      updateSpotSchema.safeParse({ inconnu: 1 }).success,
    ).toBe(false);
    expect(
      updateSpotSchema.safeParse({ nbBateauxVoile: -2 }).success,
    ).toBe(false);
  });
});

describe("listSpotsQuerySchema", () => {
  it("applique la pagination par défaut", () => {
    expect(listSpotsQuerySchema.parse({})).toEqual({ page: 1, limit: 20 });
  });

  it("normalise la recherche", () => {
    expect(
      listSpotsQuerySchema.parse({ search: "  la  torche " }),
    ).toEqual({ page: 1, limit: 20, search: "la torche" });
  });

  it("rejette une recherche vide ou trop longue", () => {
    expect(listSpotsQuerySchema.safeParse({ search: "" }).success).toBe(false);
    expect(
      listSpotsQuerySchema.safeParse({ search: "x".repeat(201) }).success,
    ).toBe(false);
  });
});

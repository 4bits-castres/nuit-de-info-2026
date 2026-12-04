import { describe, expect, it } from "vitest";
import {
  createPrelevementSchema,
  listPrelevementsQuerySchema,
  updatePrelevementSchema,
} from "../../src/modules/prelevements/prelevements.schema.js";

const VALID_INPUT = {
  ville: "La Rochelle",
  spotId: "0f8fad5b-d9cb-469f-a165-70867728950e",
  surfeur: "Alice",
  datePrelevement: "2026-01-15",
  heureDebutBaignade: "08:30",
  heureFinBaignade: "10:00",
};

describe("createPrelevementSchema", () => {
  it("accepte et normalise un prélèvement valide", () => {
    expect(createPrelevementSchema.parse(VALID_INPUT)).toEqual({
      ville: "La Rochelle",
      spotId: "0f8fad5b-d9cb-469f-a165-70867728950e",
      surfeur: "Alice",
      datePrelevement: "2026-01-15",
      heureDebutBaignade: "08:30:00",
      heureFinBaignade: "10:00:00",
    });
  });

  it("normalise les libellés et les heures", () => {
    const parsed = createPrelevementSchema.parse({
      ...VALID_INPUT,
      ville: "  La   Rochelle ",
      surfeur: "  Jean   Dupont ",
      heureDebutBaignade: "08:30:00",
    });

    expect(parsed.ville).toBe("La Rochelle");
    expect(parsed.surfeur).toBe("Jean Dupont");
    expect(parsed.heureDebutBaignade).toBe("08:30:00");
  });

  it.each([
    [{ ...VALID_INPUT, spotId: "nope" }, "uuid invalide"],
    [{ ...VALID_INPUT, datePrelevement: "2026-02-30" }, "date inexistante"],
    [{ ...VALID_INPUT, datePrelevement: "15/01/2026" }, "format de date"],
    [{ ...VALID_INPUT, heureDebutBaignade: "25:00" }, "heure invalide"],
    [{ ...VALID_INPUT, heureFinBaignade: "10:75" }, "minute invalide"],
    [{ ...VALID_INPUT, ville: "   " }, "ville vide"],
    [{ ...VALID_INPUT, surfeur: "" }, "surfeur vide"],
    [{ ...VALID_INPUT, extra: 1 }, "champ inconnu"],
    [{ ...VALID_INPUT, ville: "x".repeat(121) }, "ville trop longue"],
  ])("rejette %# (%s)", (input, _label) => {
    expect(createPrelevementSchema.safeParse(input).success).toBe(false);
  });
});

describe("updatePrelevementSchema", () => {
  it("accepte une mise à jour partielle", () => {
    expect(
      updatePrelevementSchema.parse({ heureFinBaignade: "11:15" }),
    ).toEqual({ heureFinBaignade: "11:15:00" });
  });

  it("rejette un corps vide", () => {
    expect(updatePrelevementSchema.safeParse({}).success).toBe(false);
  });

  it("rejette les champs inconnus et valeurs invalides", () => {
    expect(
      updatePrelevementSchema.safeParse({ inconnu: true }).success,
    ).toBe(false);
    expect(
      updatePrelevementSchema.safeParse({ spotId: "nope" }).success,
    ).toBe(false);
    expect(
      updatePrelevementSchema.safeParse({ datePrelevement: "2026-02-30" })
        .success,
    ).toBe(false);
  });
});

describe("listPrelevementsQuerySchema", () => {
  it("applique la pagination par défaut", () => {
    expect(listPrelevementsQuerySchema.parse({})).toEqual({
      page: 1,
      limit: 20,
    });
  });

  it("accepte et normalise tous les filtres", () => {
    expect(
      listPrelevementsQuerySchema.parse({
        ville: "  La   Rochelle ",
        surfeur: " Ali ",
        spotId: "0f8fad5b-d9cb-469f-a165-70867728950e",
        dateFrom: "2026-01-01",
        dateTo: "2026-01-31",
        page: "2",
        limit: "10",
      }),
    ).toEqual({
      page: 2,
      limit: 10,
      ville: "La Rochelle",
      surfeur: "Ali",
      spotId: "0f8fad5b-d9cb-469f-a165-70867728950e",
      dateFrom: "2026-01-01",
      dateTo: "2026-01-31",
    });
  });

  it("accepte une plage de dates réduite à un seul jour", () => {
    expect(
      listPrelevementsQuerySchema.parse({
        dateFrom: "2026-01-15",
        dateTo: "2026-01-15",
      }),
    ).toMatchObject({ dateFrom: "2026-01-15", dateTo: "2026-01-15" });
  });

  it("rejette une plage de dates inversée", () => {
    expect(
      listPrelevementsQuerySchema.safeParse({
        dateFrom: "2026-02-01",
        dateTo: "2026-01-01",
      }).success,
    ).toBe(false);
  });

  it("rejette les filtres invalides", () => {
    expect(
      listPrelevementsQuerySchema.safeParse({ spotId: "nope" }).success,
    ).toBe(false);
    expect(
      listPrelevementsQuerySchema.safeParse({ dateFrom: "2026-02-30" })
        .success,
    ).toBe(false);
    expect(
      listPrelevementsQuerySchema.safeParse({ ville: "  " }).success,
    ).toBe(false);
  });
});

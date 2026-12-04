import { describe, expect, it } from "vitest";
import {
  buildPaginationMeta,
  computeBathingDuration,
  escapeLikePattern,
  isValidDateString,
  isoDateSchema,
  labelSchema,
  normalizeLabel,
  normalizeTime,
  paginationQuerySchema,
  timeSchema,
  timeToMinutes,
  toOffset,
  uuidSchema,
} from "../../src/shared/validation.js";

describe("isValidDateString", () => {
  it.each(["2024-02-29", "2023-12-31", "2026-01-01", "2000-02-29"])(
    "accepte la date réelle %s",
    (value) => {
      expect(isValidDateString(value)).toBe(true);
    },
  );

  it.each([
    "2023-02-29",
    "2024-13-01",
    "2024-00-10",
    "2024-04-31",
    "2024-01-00",
    "2024-01-32",
    "2024-1-01",
    "abcd-ef-gh",
    "2024/01/01",
    "0099-01-01",
  ])("rejette la date invalide %s", (value) => {
    expect(isValidDateString(value)).toBe(false);
  });
});

describe("heures", () => {
  it("normalise HH:MM en HH:MM:SS", () => {
    expect(normalizeTime("08:30")).toBe("08:30:00");
    expect(normalizeTime("08:30:00")).toBe("08:30:00");
  });

  it("convertit une heure en minutes depuis minuit", () => {
    expect(timeToMinutes("00:00:00")).toBe(0);
    expect(timeToMinutes("08:30:00")).toBe(510);
    expect(timeToMinutes("23:59:00")).toBe(1439);
  });

  it("calcule une durée strictement positive", () => {
    expect(computeBathingDuration("08:15:00", "09:45:00")).toBe(90);
    expect(computeBathingDuration("23:00:00", "23:59:00")).toBe(59);
  });

  it("renvoie null quand la fin n'est pas postérieure au début", () => {
    expect(computeBathingDuration("10:00:00", "10:00:00")).toBeNull();
    expect(computeBathingDuration("10:00:00", "09:00:00")).toBeNull();
  });

  it("valide et normalise le format d'heure", () => {
    expect(timeSchema.parse("08:30")).toBe("08:30:00");
    expect(timeSchema.parse(" 08:30:00 ")).toBe("08:30:00");
    expect(timeSchema.safeParse("8:30").success).toBe(false);
    expect(timeSchema.safeParse("24:00").success).toBe(false);
    expect(timeSchema.safeParse("08:60").success).toBe(false);
    expect(timeSchema.safeParse("08:30:15").success).toBe(false);
  });
});

describe("libellés", () => {
  it("normalise les espaces", () => {
    expect(normalizeLabel("  La   Torche \t ")).toBe("La Torche");
  });

  it("valide et normalise un libellé", () => {
    expect(labelSchema("Lieu", 10).parse("  La   Torche  ")).toBe("La Torche");
    expect(labelSchema("Lieu", 3).safeParse("abcd").success).toBe(false);
    expect(labelSchema("Lieu", 10).safeParse("   ").success).toBe(false);
    expect(labelSchema("Lieu", 10, 3).safeParse("ab").success).toBe(false);
  });

  it("échappe les jokers LIKE", () => {
    expect(escapeLikePattern("100% sûr_")).toBe("100\\% sûr\\_");
    expect(escapeLikePattern("a\\b")).toBe("a\\\\b");
    expect(escapeLikePattern("simple")).toBe("simple");
  });
});

describe("identifiants et dates Zod", () => {
  it("valide un UUID", () => {
    expect(
      uuidSchema.safeParse("0f8fad5b-d9cb-469f-a165-70867728950e").success,
    ).toBe(true);
    expect(uuidSchema.safeParse("pas-un-uuid").success).toBe(false);
  });

  it("valide une date ISO réelle", () => {
    expect(isoDateSchema.parse("2024-02-29")).toBe("2024-02-29");
    expect(isoDateSchema.safeParse("2023-02-29").success).toBe(false);
    expect(isoDateSchema.safeParse("2024-1-01").success).toBe(false);
  });
});

describe("pagination", () => {
  it("applique les valeurs par défaut", () => {
    expect(paginationQuerySchema.parse({})).toEqual({ page: 1, limit: 20 });
  });

  it("convertit et borne les paramètres de requête", () => {
    expect(
      paginationQuerySchema.parse({ page: "3", limit: "50" }),
    ).toEqual({ page: 3, limit: 50 });
    expect(paginationQuerySchema.safeParse({ page: "0" }).success).toBe(false);
    expect(
      paginationQuerySchema.safeParse({ page: "1.5" }).success,
    ).toBe(false);
    expect(
      paginationQuerySchema.safeParse({ limit: "101" }).success,
    ).toBe(false);
    expect(
      paginationQuerySchema.safeParse({ limit: "0" }).success,
    ).toBe(false);
  });

  it("calcule le décalage SQL", () => {
    expect(toOffset({ page: 1, limit: 20 })).toEqual({
      limit: 20,
      offset: 0,
    });
    expect(toOffset({ page: 3, limit: 10 })).toEqual({
      limit: 10,
      offset: 20,
    });
  });

  it("construit les métadonnées de pagination", () => {
    expect(buildPaginationMeta(0, 1, 20)).toEqual({
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
    });
    expect(buildPaginationMeta(21, 2, 20)).toEqual({
      page: 2,
      limit: 20,
      total: 21,
      totalPages: 2,
    });
  });
});

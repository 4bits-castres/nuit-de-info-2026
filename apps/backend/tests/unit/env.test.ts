import { describe, expect, it } from "vitest";
import { parseEnv } from "../../src/config/env.js";

const VALID_ENV = {
  NODE_ENV: "production",
  PORT: "8080",
  DATABASE_URL: "postgres://user:pass@localhost:5432/db",
} as NodeJS.ProcessEnv;

describe("parseEnv", () => {
  it("retourne une configuration valide", () => {
    expect(parseEnv(VALID_ENV)).toEqual({
      NODE_ENV: "production",
      PORT: 8080,
      DATABASE_URL: "postgres://user:pass@localhost:5432/db",
    });
  });

  it("applique les valeurs par défaut", () => {
    expect(
      parseEnv({
        DATABASE_URL: "postgresql://localhost:5432/db",
      }),
    ).toEqual({
      NODE_ENV: "development",
      PORT: 3000,
      DATABASE_URL: "postgresql://localhost:5432/db",
    });
  });

  it("rejette une URL de base manquante", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });

  it("rejette une URL non PostgreSQL", () => {
    expect(() =>
      parseEnv({ DATABASE_URL: "mysql://localhost/db" }),
    ).toThrow(/PostgreSQL/);
  });

  it("rejette un port invalide", () => {
    expect(() =>
      parseEnv({
        DATABASE_URL: "postgres://localhost/db",
        PORT: "abc",
      }),
    ).toThrow(/PORT/);

    expect(() =>
      parseEnv({
        DATABASE_URL: "postgres://localhost/db",
        PORT: "70000",
      }),
    ).toThrow(/PORT/);
  });

  it("rejette un NODE_ENV inconnu", () => {
    expect(() =>
      parseEnv({
        DATABASE_URL: "postgres://localhost/db",
        NODE_ENV: "staging",
      }),
    ).toThrow(/NODE_ENV/);
  });
});

import { Pool } from "pg";
import { describe, expect, it } from "vitest";
import { createDatabase } from "../../src/db/client.js";

describe("createDatabase", () => {
  it("crée un pool et une connexion Drizzle sans se connecter", async () => {
    const connection = createDatabase(
      "postgres://user:password@127.0.0.1:5432/base_inexistante",
      2,
    );

    expect(connection.pool).toBeInstanceOf(Pool);
    expect(connection.db).toBeDefined();

    await connection.pool.end();
  });
});

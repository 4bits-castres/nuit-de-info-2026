import { getTableConfig } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import {
  prelevements,
  prelevementsRelations,
  spots,
  spotsRelations,
} from "../../src/db/schema.js";

describe("schéma Drizzle", () => {
  it("définit la clé étrangère vers le spot avec suppression restreinte", () => {
    const config = getTableConfig(prelevements);

    expect(config.foreignKeys).toHaveLength(1);
    const foreignKey = config.foreignKeys[0]!;
    const reference = foreignKey.reference();

    expect(reference.foreignTable).toBe(spots);
    expect(foreignKey.onDelete).toBe("restrict");
  });

  it("expose les relations entre spots et prélèvements", () => {
    expect(spotsRelations).toBeDefined();
    expect(prelevementsRelations).toBeDefined();
  });
});

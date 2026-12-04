import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import { PrelevementsRepository } from "../../src/modules/prelevements/prelevements.repository.js";
import { SpotsRepository } from "../../src/modules/spots/spots.repository.js";
import {
  createPrelevement,
  createSpot,
  createTestContext,
  type TestContext,
} from "../helpers/test-context.js";

let context: TestContext;
let spots: SpotsRepository;
let prelevements: PrelevementsRepository;

const UNKNOWN_ID = "11111111-1111-4111-8111-111111111111";

beforeAll(async () => {
  context = await createTestContext();
  spots = new SpotsRepository(context.db);
  prelevements = new PrelevementsRepository(context.db);
});

afterAll(async () => {
  await context.close();
});

beforeEach(async () => {
  await context.reset();
});

describe("SpotsRepository", () => {
  it("retourne null / false pour un spot inexistant", async () => {
    expect(await spots.findById(UNKNOWN_ID)).toBeNull();
    expect(await spots.findByLieu("Inexistant")).toBeNull();
    expect(await spots.update(UNKNOWN_ID, { lieu: "X" })).toBeNull();
    expect(await spots.delete(UNKNOWN_ID)).toBe(false);
  });

  it("pagine une liste vide au-delà du total", async () => {
    await createSpot(context.app, { lieu: "La Torche" });

    const result = await spots.list({ limit: 20, offset: 50 });

    expect(result.items).toEqual([]);
    expect(result.total).toBe(1);
  });
});

describe("PrelevementsRepository", () => {
  it("retourne null / false pour un prélèvement inexistant", async () => {
    expect(await prelevements.findById(UNKNOWN_ID)).toBeNull();
    expect(
      await prelevements.update(UNKNOWN_ID, { ville: "X" }),
    ).toBeNull();
    expect(await prelevements.delete(UNKNOWN_ID)).toBe(false);
  });

  it("liste sans filtre et avec pagination", async () => {
    const spot = await createSpot(context.app, { lieu: "La Torche" });
    await createPrelevement(context.app, {
      spotId: spot.id,
      datePrelevement: "2026-01-10",
    });
    await createPrelevement(context.app, {
      spotId: spot.id,
      datePrelevement: "2026-01-11",
    });

    const result = await prelevements.list({ limit: 1, offset: 0 });

    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(2);
    expect(result.items[0]?.spot.id).toBe(spot.id);
  });
});

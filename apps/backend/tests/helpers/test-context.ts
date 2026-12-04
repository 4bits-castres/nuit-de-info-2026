import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { Express } from "express";
import request from "supertest";
import { createApp } from "../../src/app.js";
import { buildServices } from "../../src/container.js";
import type { Database } from "../../src/db/client.js";
import * as schema from "../../src/db/schema.js";
import type { Prelevement, Spot } from "../../src/db/schema.js";

const MIGRATIONS_FOLDER = fileURLToPath(
  new URL("../../drizzle", import.meta.url),
);

export interface TestContext {
  app: Express;
  db: Database;
  reset: () => Promise<void>;
  close: () => Promise<void>;
}

/**
 * Démarre une base PostgreSQL réelle en WASM (PGlite), applique les
 * migrations Drizzle puis construit l'application complète.
 */
export async function createTestContext(): Promise<TestContext> {
  const client = new PGlite();
  await client.waitReady;

  const pgliteDb = drizzle(client, { schema });
  await migrate(pgliteDb, { migrationsFolder: MIGRATIONS_FOLDER });

  const db = pgliteDb as unknown as Database;
  const app = createApp(buildServices(db));

  return {
    app,
    db,
    reset: async () => {
      await db.execute(
        sql`TRUNCATE TABLE "prelevements", "spots" RESTART IDENTITY CASCADE`,
      );
    },
    close: async () => {
      await client.close();
    },
  };
}

export async function createSpot(
  app: Express,
  body: Record<string, unknown> = {},
): Promise<Spot> {
  const response = await request(app)
    .post("/api/spots")
    .send({ lieu: "La Torche", ...body });

  if (response.status !== 201) {
    throw new Error(
      `Création du spot impossible (${response.status}) : ${JSON.stringify(response.body)}`,
    );
  }

  return response.body.data as Spot;
}

export interface PrelevementOverrides {
  ville?: string;
  spotId: string;
  surfeur?: string;
  datePrelevement?: string;
  heureDebutBaignade?: string;
  heureFinBaignade?: string;
}

export async function createPrelevement(
  app: Express,
  overrides: PrelevementOverrides,
): Promise<Prelevement> {
  const response = await request(app)
    .post("/api/prelevements")
    .send({
      ville: "La Rochelle",
      surfeur: "Alice",
      datePrelevement: "2026-01-15",
      heureDebutBaignade: "08:30",
      heureFinBaignade: "10:00",
      ...overrides,
    });

  if (response.status !== 201) {
    throw new Error(
      `Création du prélèvement impossible (${response.status}) : ${JSON.stringify(response.body)}`,
    );
  }

  return response.body.data as Prelevement;
}

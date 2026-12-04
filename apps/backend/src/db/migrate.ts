import "dotenv/config";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { parseEnv } from "../config/env.js";
import { createDatabase } from "./client.js";

const env = parseEnv();
const { db, pool } = createDatabase(env.DATABASE_URL);

try {
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("Migrations appliquées avec succès.");
} finally {
  await pool.end();
}

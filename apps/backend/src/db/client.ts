import { drizzle } from "drizzle-orm/node-postgres";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema.js";

/**
 * Type commun à tous les repositories. La production utilise le driver
 * `node-postgres` ; les tests utilisent PGlite (PostgreSQL en WASM) et castent
 * la connexion vers ce type, les méthodes Drizzle étant identiques.
 */
export type Database = NodePgDatabase<typeof schema>;

export interface DatabaseConnection {
  db: Database;
  pool: Pool;
}

export function createDatabase(
  connectionString: string,
  maxConnections = 10,
): DatabaseConnection {
  const pool = new Pool({
    connectionString,
    max: maxConnections,
  });

  return {
    db: drizzle(pool, { schema }),
    pool,
  };
}

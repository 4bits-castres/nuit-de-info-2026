import "dotenv/config";
import { createApp } from "./app.js";
import { parseEnv } from "./config/env.js";
import { buildServices } from "./container.js";
import { createDatabase } from "./db/client.js";

const env = parseEnv();
const { db, pool } = createDatabase(env.DATABASE_URL);
const app = createApp(buildServices(db));

const server = app.listen(env.PORT, () => {
  console.log(
    `API prête sur http://localhost:${env.PORT} (${env.NODE_ENV})`,
  );
});

function shutdown(): void {
  console.log("Arrêt du serveur…");
  server.close(() => {
    void pool.end().finally(() => {
      process.exit(0);
    });
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

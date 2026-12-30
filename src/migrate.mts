import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";
import { z } from "zod";

const LOCK_TIMEOUT_MS = 5_000;
const NO_TIMEOUT = 0;
const MIGRATIONS_FOLDER = "./drizzle";

// The app's env module would demand unused secrets
// SET needs one connection, which Neon's pooled URL doesn't promise
const connectionString = z
  .url()
  .parse(process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL);

const client = new Client({ connectionString });
await client.connect();

try {
  // Fail the deploy instead of blocking queries
  await client.query(`SET lock_timeout = ${LOCK_TIMEOUT_MS}`);
  await client.query(`SET statement_timeout = ${NO_TIMEOUT}`);
  await migrate(drizzle(client), { migrationsFolder: MIGRATIONS_FOLDER });
} finally {
  await client.end();
}

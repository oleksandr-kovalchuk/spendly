import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import { env } from "@/env";
import { logger } from "@/shared/lib/logger";

import * as appSchema from "./app-schema";
import * as authSchema from "./auth-schema";

const POOL_MAX_CONNECTIONS = 10;
const CONNECTION_TIMEOUT_MS = 5_000;
const STATEMENT_TIMEOUT_MS = 10_000;

const globalForDb = globalThis as unknown as { pool?: Pool };

// Dev reloads reuse the pool
const pool =
  globalForDb.pool ??
  new Pool({
    connectionString: env.DATABASE_URL,
    max: POOL_MAX_CONNECTIONS,
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
    statement_timeout: STATEMENT_TIMEOUT_MS,
  });

if (!globalForDb.pool) {
  globalForDb.pool = pool;

  // Without a listener, a dropped idle connection crashes the process
  pool.on("error", (error) => {
    logger.error({ err: error }, "An idle database connection failed");
  });
}

attachDatabasePool(pool);

export const db = drizzle(pool, { schema: { ...authSchema, ...appSchema }, casing: "snake_case" });

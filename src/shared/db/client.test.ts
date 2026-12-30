import { Client } from "pg";
import { expect, test, vi } from "vitest";

import { env } from "@/env";
import { logger } from "@/shared/lib/logger";

import { db } from "./client";

test("an idle connection that the database drops is logged, and the pool goes on", async () => {
  const log = vi.spyOn(logger, "error").mockImplementation(() => {});
  const { rows } = await db.$client.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");

  const admin = new Client({ connectionString: env.DATABASE_URL });
  await admin.connect();
  await admin.query("SELECT pg_terminate_backend($1)", [rows[0]?.pid]);
  await admin.end();

  await vi.waitFor(() =>
    expect(log).toHaveBeenCalledWith(
      { err: expect.any(Error) },
      "An idle database connection failed",
    ),
  );
  await expect(db.$client.query("SELECT 1 AS one")).resolves.toMatchObject({ rows: [{ one: 1 }] });
});
